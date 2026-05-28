from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
import models, schemas
from database import get_db
from utils.auth import get_current_user, get_current_admin

router = APIRouter(prefix="/categories", tags=["categories"])

@router.get("/", response_model=List[schemas.CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return db.query(models.Category).all()

@router.post("/", response_model=schemas.CategoryResponse)
def create_category(category: schemas.CategoryCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    new_category = models.Category(
        name=category.name,
        description=category.description,
        image=category.image
    )
    db.add(new_category)
    db.commit()
    db.refresh(new_category)
    
    # Assign products if provided
    if category.product_ids:
        products = db.query(models.Product).filter(models.Product.id.in_(category.product_ids)).all()
        for p in products:
            p.category_id = new_category.id
        db.commit()
        
    return new_category
