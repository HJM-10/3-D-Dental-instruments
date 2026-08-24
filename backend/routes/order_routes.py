from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
import models, schemas
from database import get_db
from utils.auth import get_current_user, get_current_admin
import os
import uuid
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

router = APIRouter(prefix="/orders", tags=["orders"])

class OrderStatusUpdate(BaseModel):
    status: str

@router.post("/create", response_model=schemas.OrderResponse)
def create_order(order_req: schemas.OrderCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = db.query(models.Cart).filter(models.Cart.user_id == current_user.id).first()
    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    total_price = 0
    for item in cart.items:
        total_price += item.product.base_price * item.quantity
        
    new_order = models.Order(
        user_id=current_user.id,
        total_price=total_price,
        status="pending_approval",
        contact_method=order_req.contact_method,
        contact_value=order_req.contact_value
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)
    
    for item in cart.items:
        order_item = models.OrderItem(
            order_id=new_order.id,
            product_id=item.product_id,
            quantity=item.quantity,
            configuration=item.configuration
        )
        db.add(order_item)
        db.delete(item) # remove from cart
        
    db.commit()
    db.refresh(new_order)
    
    # Placeholder for Email + WhatsApp notifications
    print(f"Notification: New order placed. Order ID {new_order.id}")
    
    return new_order

@router.post("/custom", response_model=schemas.OrderResponse)
def create_custom_order(
    request: schemas.CustomOrderCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    product = db.query(models.Product).filter(models.Product.id == request.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    new_order = models.Order(
        user_id=current_user.id,
        total_price=0.0,
        status="pending_quote",
        contact_method="email", # default for custom quotes if not specified
        contact_value=current_user.email
    )
    db.add(new_order)
    db.commit()
    db.refresh(new_order)

    order_item = models.OrderItem(
        order_id=new_order.id,
        product_id=product.id,
        quantity=1,
        configuration={"type": "custom_kit", "slots": request.slots}
    )
    db.add(order_item)
    db.commit()

    # Generate PDF
    try:
        from routes.blender_routes import GENERATED_DIR
    except ImportError:
        WORKSPACE_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
        GENERATED_DIR = os.path.join(WORKSPACE_ROOT, "generated")
        os.makedirs(GENERATED_DIR, exist_ok=True)

    pdf_filename = f"quote_request_{new_order.id}_{uuid.uuid4().hex[:8]}.pdf"
    pdf_path = os.path.join(GENERATED_DIR, pdf_filename)

    c = canvas.Canvas(pdf_path, pagesize=letter)
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, 750, f"Custom Quote Request - Order #{new_order.id}")
    
    c.setFont("Helvetica", 12)
    c.drawString(50, 720, f"Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC")
    c.drawString(50, 700, f"Client: {current_user.name} ({current_user.email})")
    c.drawString(50, 680, f"Product: {product.name}")
    
    y = 640
    c.setFont("Helvetica-Bold", 14)
    c.drawString(50, y, "Configured Slots:")
    y -= 20
    
    c.setFont("Helvetica", 10)
    for slot_name, params in request.slots.items():
        if y < 100:
            c.showPage()
            y = 750
            c.setFont("Helvetica", 10)
            
        c.setFont("Helvetica-Bold", 10)
        c.drawString(50, y, f"{slot_name}:")
        y -= 15
        
        c.setFont("Helvetica", 10)
        param_str = ", ".join([f"{k}: {v}" for k, v in params.items()])
        c.drawString(70, y, param_str[:100] + ("..." if len(param_str) > 100 else "")) 
        y -= 20

    c.save()

    pdf_url = f"/generated/{pdf_filename}"
    order_item.configuration["pdf_url"] = pdf_url
    
    # Needs to be re-assigned because JSON cols in sqlalchemy sometimes don't detect in-place dict updates
    db.execute(
        models.OrderItem.__table__.update().where(models.OrderItem.id == order_item.id).values(configuration=order_item.configuration)
    )
    db.commit()
    db.refresh(new_order)

    print(f"Notification: Custom quote requested. Order ID {new_order.id}. PDF generated at {pdf_url}")
    return new_order


@router.get("/", response_model=List[schemas.OrderResponse])
def get_orders(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if current_user.role in {"admin", "super_admin"}:
        return db.query(models.Order).all()
    return db.query(models.Order).filter(models.Order.user_id == current_user.id).all()

@router.put("/{id}/status", response_model=schemas.OrderResponse)
def update_order_status(id: int, status_update: OrderStatusUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    order = db.query(models.Order).filter(models.Order.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    order.status = status_update.status
    db.commit()
    db.refresh(order)
    return order

@router.put("/{id}/review", response_model=schemas.OrderResponse)
def review_order(id: int, review: schemas.OrderReview, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    order = db.query(models.Order).filter(models.Order.id == id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if review.action == "approve":
        order.status = "approved"
    elif review.action == "deny":
        order.status = "denied"
    elif review.action == "requote":
        if review.new_price is None:
            raise HTTPException(status_code=400, detail="New price required for requote")
        order.total_price = review.new_price
        order.status = "requoted"
    else:
        raise HTTPException(status_code=400, detail="Invalid action")
        
    db.commit()
    db.refresh(order)
    return order

@router.put("/{id}/accept-requote", response_model=schemas.OrderResponse)
def accept_requote(id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    order = db.query(models.Order).filter(models.Order.id == id, models.Order.user_id == current_user.id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if order.status != "requoted" and order.status != "pending_quote":
        raise HTTPException(status_code=400, detail="Order is not in a state to be accepted")
        
    order.status = "approved"
    db.commit()
    db.refresh(order)
    return order
