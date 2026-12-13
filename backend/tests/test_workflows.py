import errno
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

with patch.dict(os.environ, DATABASE_URL="sqlite://", JWT_SECRET="workflow-tests"):
    import models
    import schemas
    from alter_db import ensure_order_columns
    from database import Base
    from routes import analytics_routes, blender_routes, cart_routes, order_routes, product_routes


class BlenderLaunch(unittest.TestCase):
    def test_quoted_executable_path(self):
        with patch.dict(os.environ, BLENDER_PATH=' "/custom path/blender" '), \
                patch.object(blender_routes.shutil, "which", return_value="/custom path/blender") as which:
            self.assertEqual(blender_routes.executable(), "/custom path/blender")
            which.assert_called_once_with("/custom path/blender")

    def test_stale_path_uses_packaged_blender(self):
        with patch.dict(os.environ, BLENDER_PATH="/missing/blender"), \
                patch.object(blender_routes.shutil, "which", side_effect=[None, "/opt/blender/blender"]) as which, \
                patch.object(blender_routes.os, "name", "posix"), self.assertLogs(level="WARNING"):
            self.assertEqual(blender_routes.executable(), "/opt/blender/blender")
            which.assert_called_with("/opt/blender/blender")

    def test_launch_diagnostics(self):
        for code, message in [(errno.ENOENT, "missing"), (errno.EACCES, "denied"), (errno.ENOEXEC, "incompatible")]:
            with self.subTest(code=code), self.assertLogs(level="ERROR"), \
                    patch.object(blender_routes.subprocess, "run", side_effect=OSError(code, "test")), \
                    self.assertRaises(HTTPException) as error:
                blender_routes.invoke("sample.blend", "inspect_template.py")
            self.assertEqual(error.exception.status_code, 503)
            self.assertIn(message, error.exception.detail)


class Workflows(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(engine)
        self.db = Session(engine, autoflush=False)
        self.addCleanup(self.db.close)
        self.user = models.User(name="Buyer", email="buyer@example.org", password="unused")
        self.admin = models.User(name="Admin", email="admin@example.org", password="unused", role="admin")
        self.product = models.Product(name="Test", stock_amount=3, base_price=4)
        self.db.add_all([self.user, self.admin, self.product])
        self.db.commit()

    def test_upgrade_twice_preserves_data(self):
        engine = create_engine("sqlite://")
        self.addCleanup(engine.dispose)
        with engine.begin() as conn:
            conn.exec_driver_sql("CREATE TABLE orders (id INTEGER, contact_value VARCHAR)")
            conn.exec_driver_sql("INSERT INTO orders VALUES (1, 'saved')")
        ensure_order_columns(engine)
        ensure_order_columns(engine)
        with engine.connect() as conn:
            row = conn.exec_driver_sql("SELECT contact_value, contact_method, shipping_carrier FROM orders").one()
            self.assertEqual(tuple(row), ("saved", None, None))

    def test_invalid_inputs(self):
        for model, fields in [
            (schemas.CartItemCreate, dict(product_id=1, quantity=0)),
            (schemas.ProductUpdate, dict(stock_amount=-1)),
            (schemas.ProductCreate, dict(name="Test", base_price=-1)),
            (schemas.OrderReview, dict(action="requote", new_price=float("inf"))),
            (schemas.CustomOrderCreate, dict(product_id=1, slots={})),
            (order_routes.OrderStatusUpdate, dict(status="typo")),
        ]:
            with self.subTest(fields=fields), self.assertRaises(ValidationError):
                model(**fields)

    def test_visibility(self):
        self.product.category = models.Category(name="Internal", is_private=True)
        self.db.commit()
        for viewer in (None, self.user):
            self.assertEqual(product_routes.get_products(self.db, viewer), [])
            with self.assertRaises(HTTPException) as error:
                product_routes.get_product(self.product.id, self.db, viewer)
            self.assertEqual(error.exception.status_code, 404)
        self.assertEqual(product_routes.get_products(self.db, self.admin), [self.product])
        with self.assertRaises(HTTPException):
            self.add(1)

    def add(self, quantity):
        item = schemas.CartItemCreate(product_id=self.product.id, quantity=quantity)
        return cart_routes.add_to_cart(item, self.db, self.user)

    def test_checkout(self):
        self.add(2)
        with self.assertRaises(HTTPException):
            self.add(2)
        self.add(1)
        request = schemas.OrderCreate(contact_method="email", contact_value=self.user.email, shipping_carrier="UPS")
        self.product.stock_amount = 2
        self.db.commit()
        with self.assertRaises(HTTPException):
            order_routes.create_order(request, self.db, self.user)
        self.product.stock_amount = 3
        self.db.commit()
        order = order_routes.create_order(request, self.db, self.user)
        self.assertEqual(schemas.OrderResponse.model_validate(order).total_price, 12)
        self.assertEqual(order.shipping_carrier, "UPS")
        self.assertEqual(analytics_routes.get_dashboard_metrics(self.db, self.admin)["total_revenue"], 0)
        order.status = "approved"
        self.product.base_price = 100
        self.db.commit()
        metrics = analytics_routes.get_dashboard_metrics(self.db, self.admin)
        self.assertEqual(metrics["total_revenue"], 12)
        self.assertEqual(metrics["top_selling_products"][0]["revenue"], 12)
        self.assertEqual(self.db.query(models.CartItem).count(), 0)
        self.assertEqual(order_routes.get_order(order.id, self.db, self.admin), order)
        other = models.User(id=99, role="user")
        with self.assertRaises(HTTPException):
            order_routes.get_order(order.id, self.db, other)

    def quote(self):
        request = schemas.CustomOrderCreate(product_id=self.product.id, slots={"A": {"Width": 2}})
        with tempfile.TemporaryDirectory() as folder, patch.multiple(
            blender_routes, GENERATED_DIR=folder, TEMPLATES_DIR=folder
        ):
            order = order_routes.create_custom_order(request, self.db, self.user)
            pdf = Path(folder) / Path(order.items[0].configuration["pdf_url"]).name
            self.assertTrue(pdf.read_bytes().startswith(b"%PDF"))
            return order

    def test_quote_review(self):
        order = self.quote()
        with self.assertRaises(HTTPException):
            order_routes.accept_requote(order.id, self.db, self.user)
        review = schemas.OrderReview(action="requote", new_price=8)
        order_routes.review_order(order.id, review, self.db, self.admin)
        order_routes.accept_requote(order.id, self.db, self.user)
        self.assertEqual((order.status, order.total_price), ("approved", 8))
        with self.assertRaises(HTTPException):
            order_routes.review_order(order.id, review, self.db, self.admin)

    def test_bad_upload_preserves_schema(self):
        import io
        from fastapi import UploadFile
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder)
            blender_routes.atomic_json(path / "schema.json", {"inputs": ["previous"]})
            with patch.object(blender_routes, "invoke", side_effect=HTTPException(422)):
                with self.assertRaises(HTTPException):
                    blender_routes.upload_template(UploadFile(io.BytesIO(b"bad"), filename="model.blend"), path)
            self.assertEqual(blender_routes.schema_for(path)["inputs"], ["previous"])

    def test_reject_bad_parameters(self):
        for kind, val in [("integer", 1.1), ("boolean", 1), ("vector", [1]), ("float", 12)]:
            with self.subTest(kind=kind), self.assertRaises(HTTPException):
                blender_routes.validate({"type": kind, "name": "Test", "maximum": 10}, val)

    def test_failed_pdf_does_not_commit_order(self):
        with patch("reportlab.platypus.SimpleDocTemplate.build", side_effect=OSError):
            with self.assertRaises(OSError):
                self.quote()
        self.db.close()
        self.assertEqual(self.db.query(models.Order).count(), 0)
        self.assertEqual(self.db.query(models.OrderItem).count(), 0)
