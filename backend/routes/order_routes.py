from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
import models, schemas
from database import get_db
from utils.auth import get_current_user, get_current_admin

router = APIRouter(prefix="/orders", tags=["orders"])

class OrderStatusUpdate(BaseModel):
    status: str

@router.post("/create", response_model=schemas.OrderResponse)
def create_order(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    cart = db.query(models.Cart).filter(models.Cart.user_id == current_user.id).first()
    if not cart or not cart.items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    total_price = 0
    for item in cart.items:
        total_price += item.product.base_price * item.quantity
        
    new_order = models.Order(
        user_id=current_user.id,
        total_price=total_price,
        status="pending"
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
