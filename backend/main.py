from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import text
import re
from fastapi.middleware.cors import CORSMiddleware
from alter_db import ensure_order_columns
from database import engine, Base
import models
from fastapi.staticfiles import StaticFiles
import os
from routes import auth_routes, category_routes, product_routes, cart_routes, order_routes, user_routes, analytics_routes, blender_routes

# Create tables
Base.metadata.create_all(bind=engine)

ensure_order_columns(engine)

app = FastAPI(title="DNF Trading API")

# Use explicit frontend origins in production and keep localhost defaults for development.
origins = os.getenv("CORS_ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in origins.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(category_routes.router)
app.include_router(product_routes.router)
app.include_router(cart_routes.router)
app.include_router(order_routes.router)
app.include_router(user_routes.router)
app.include_router(analytics_routes.router)
app.include_router(blender_routes.router)

from storage import GENERATED, UPLOADS

@app.get("/health")
def health():
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/generated/{filename}")
def preview(filename: str):
    if not re.fullmatch(r"[A-Za-z0-9_-]+[.]glb", filename) or not (GENERATED / filename).is_file():
        raise HTTPException(404)
    return FileResponse(GENERATED / filename, media_type="model/gltf-binary")


app.mount("/uploads", StaticFiles(directory=UPLOADS), name="uploads")

@app.get("/")
def read_root():
    return {"message": "Welcome to DNF Trading API"}
