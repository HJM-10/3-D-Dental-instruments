from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
import models
from database import get_db
from utils.auth import get_current_admin

router = APIRouter(prefix="/analytics", tags=["analytics"])

@router.get("/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    total_users = db.query(models.User).count()
    total_orders = db.query(models.Order).count()
    
    # Calculate total revenue from all orders
    total_revenue = db.query(func.sum(models.Order.total_price)).scalar() or 0.0
    
    recent_orders = db.query(models.Order).order_by(models.Order.created_at.desc()).limit(5).all()
    
    return {
        "total_users": total_users,
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "recent_orders": [
            {"id": o.id, "total": o.total_price, "status": o.status} for o in recent_orders
        ]
    }
