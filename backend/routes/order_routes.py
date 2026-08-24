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
        total_price=float(product.base_price * len(request.slots)) if product.base_price else 0.0,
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
        configuration={"type": "custom_kit", "slots": request.slots, "display_slots": request.display_slots}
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
    slots_to_print = request.display_slots if request.display_slots and len(request.display_slots) > 0 else request.slots
    
    # Load schema if available for the raw slots fallback
    import json
    schema = None
    try:
        from routes.blender_routes import TEMPLATES_DIR
        schema_path = os.path.join(TEMPLATES_DIR, str(product.id), "schema.json")
        if os.path.exists(schema_path):
            with open(schema_path, "r") as f:
                schema = json.load(f)
    except Exception:
        pass

    UNIT_SCALERS = {
        'none': {'suffix': ''},
        'm': {'suffix': ' m'},
        'cm': {'suffix': ' cm'},
        'mm': {'suffix': ' mm'},
        'in': {'suffix': ' in'},
        'ft': {'suffix': ' ft'},
        'rad': {'suffix': ' rad'},
        'deg': {'suffix': '°'}
    }

    # First, process and group all slots by their printed output
    grouped_slots = {}
    for slot_name, params in slots_to_print.items():
        if not params:
            continue
            
        filtered_entries = []
        if request.display_slots and len(request.display_slots) > 0:
            # display_slots already contains nice strings
            filtered_entries = [f"{k}: {v}" for k, v in params.items()]
        else:
            if schema and "inputs" in schema:
                for input_def in schema["inputs"]:
                    if input_def.get("hidden"):
                        continue
                    raw_val = params.get(input_def["id"])
                    if raw_val is None:
                        continue
                        
                    unit_key = input_def.get("unit", "none")
                    suffix = UNIT_SCALERS.get(unit_key, {}).get("suffix", "")
                    
                    scaler = 1
                    if unit_key == 'cm': scaler = 100
                    elif unit_key == 'mm': scaler = 1000
                    elif unit_key == 'in': scaler = 39.3701
                    elif unit_key == 'ft': scaler = 3.28084
                    elif unit_key == 'deg': scaler = 57.2957795
                    
                    if isinstance(raw_val, (int, float)):
                        display_val = f"{raw_val * scaler:.2f}{suffix}"
                    else:
                        display_val = str(raw_val)
                        
                    filtered_entries.append(f"{input_def['name']}: {display_val}")
            else:
                filtered_params = {k: v for k, v in params.items() if "Smooth by Angle" not in k and "Boolean" not in k}
                if not filtered_params:
                    filtered_params = params
                filtered_entries = [f"{k.split('::')[-1].replace('Socket_', 'Param ')}: {v}" for k, v in filtered_params.items()]

        if not filtered_entries:
            continue
            
        hash_key = json.dumps(filtered_entries)
        if hash_key not in grouped_slots:
            grouped_slots[hash_key] = {"slots": [], "entries": filtered_entries}
        grouped_slots[hash_key]["slots"].append(slot_name)
        
    # Now print the grouped slots
    for group in grouped_slots.values():
        slot_names = group["slots"]
        
        # Format the slot name header nicely
        if len(slot_names) == 1:
            slot_label = f"{slot_names[0]}:"
        elif len(slot_names) <= 3:
            slot_label = f"{', '.join(slot_names)}:"
        else:
            slot_label = f"{len(slot_names)} slots (e.g. {', '.join(slot_names[:3])}):"
            
        if y < 100:
            c.showPage()
            y = 750
            c.setFont("Helvetica", 10)
            
        c.setFont("Helvetica-Bold", 10)
        c.drawString(50, y, slot_label)
        y -= 15
        
        c.setFont("Helvetica", 10)
        param_str = ", ".join(group["entries"])
        
        # Split long strings into multiple lines
        import textwrap
        lines = textwrap.wrap(param_str, width=90)
        for line in lines:
            if y < 100:
                c.showPage()
                y = 750
                c.setFont("Helvetica", 10)
            c.drawString(70, y, line) 
            y -= 15
        
        y -= 5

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
