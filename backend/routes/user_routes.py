from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
import models, schemas
from database import get_db
from utils.auth import get_current_user, get_password_hash, get_current_admin

router = APIRouter(prefix="/users", tags=["users"])

class UserUpdate(BaseModel):
    name: str
    password: Optional[str] = None
    profile_image: Optional[str] = None

@router.put("/me", response_model=schemas.UserResponse)
def update_profile(user_update: UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    current_user.name = user_update.name
    
    if user_update.password:
        current_user.password = get_password_hash(user_update.password)
        
    if user_update.profile_image:
        # Strict limit done on frontend, but we can check string length (2MB base64 ~ 2.8 million chars)
        if len(user_update.profile_image) > 3000000:
            raise HTTPException(status_code=400, detail="Image is too large. Max 2MB allowed.")
        current_user.profile_image = user_update.profile_image
    
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/", response_model=List[schemas.UserResponse])
def get_all_users(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    return db.query(models.User).all()
