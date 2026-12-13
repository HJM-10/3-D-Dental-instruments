from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import models, schemas
from database import get_db
from utils.auth import optional_user, get_current_admin
from utils.catalog import visible_products, available_product
import uuid
import shutil
from storage import UPLOADS

router = APIRouter(prefix="/products", tags=["products"])

@router.post("/upload-image")
def upload_image(file: UploadFile = File(...), current_user: models.User = Depends(get_current_admin)):
    from PIL import Image, UnidentifiedImageError

    if file.size and file.size > 10 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 10 MiB.")
    try:
        with Image.open(file.file) as image:
            extension = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}.get(image.format)
            if not extension or image.width * image.height > 24000000:
                raise HTTPException(422, "Use JPEG, PNG or WebP up to 24 megapixels.")
            image.verify()
        file.file.seek(0)
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Invalid image.") from exc
    filename = uuid.uuid4().hex + extension
    with (UPLOADS / filename).open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    return {"url": f"/uploads/{filename}"}


@router.get("/", response_model=List[schemas.ProductResponse])
def get_products(db: Session = Depends(get_db), current_user=Depends(optional_user)):
    return visible_products(db, current_user).all()

@router.get("/uncategorized", response_model=List[schemas.ProductResponse])
def get_uncategorized_products(db: Session = Depends(get_db)):
    return db.query(models.Product).filter(models.Product.category_id == None).all()

@router.get("/{id}", response_model=schemas.ProductResponse)
def get_product(id: int, db: Session = Depends(get_db), current_user=Depends(optional_user)):
    return available_product(db, current_user, id)

@router.post("/", response_model=schemas.ProductResponse)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    new_product = models.Product(
        name=product.name,
        sku=product.sku,
        description=product.description,
        base_price=product.base_price,
        stock_amount=product.stock_amount,
        category_id=product.category_id,
        configurable=product.configurable,
        images=product.images,
        model_3d_url=product.model_3d_url
    )
    db.add(new_product)
    db.flush()

    if product.configurable and product.configurations:
        for config in product.configurations:
            new_config = models.ProductConfiguration(
                product_id=new_product.id,
                field_name=config.field_name,
                field_type=config.field_type,
                options=config.options
            )
            db.add(new_config)
    db.commit()
    db.refresh(new_product)
        
    return new_product

@router.put("/{id}", response_model=schemas.ProductResponse)
def update_product(id: int, product_update: schemas.ProductUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_admin)):
    product = db.query(models.Product).filter(models.Product.id == id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    update_data = product_update.model_dump(exclude_unset=True)
    for key in ("name", "base_price", "stock_amount", "configurable"):
        if key in update_data and update_data[key] is None:
            raise HTTPException(status_code=422, detail=f"{key} cannot be null")
    for key, value in update_data.items():
        setattr(product, key, value)
    
    db.commit()
    db.refresh(product)
    return product
