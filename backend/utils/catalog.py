from fastapi import HTTPException

import models
from utils.auth import ADMIN_ROLES


def visible_products(db, user):
    query = db.query(models.Product)
    if user and user.role in ADMIN_ROLES:
        return query
    return query.filter(
        models.Product.category_id.is_(None)
        | models.Product.category.has(models.Category.is_private.is_(False))
    )


def available_product(db, user, product_id):
    product = visible_products(db, user).filter(models.Product.id == product_id).first()
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


def check_stock(product, quantity):
    if quantity < 1 or quantity > (product.stock_amount or 0):
        raise HTTPException(status_code=409, detail=f"Check the available quantity for {product.name}")
