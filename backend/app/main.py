import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from .db.database import engine, Base
from .api.routes import products, orders, auth, addresses, cart, reviews, analytics, payments, ml, schemes, users

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables asynchronously on startup
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    
    yield # App runs here
    
    # Shutdown logic
    await engine.dispose()

app = FastAPI(
    title="MkulimaTrade E-commerce API",
    description="Production-Ready Backend for the MkulimaTrade Agritech Platform",
    version="2.0.0",
    lifespan=lifespan
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure static/uploads directory exists
os.makedirs("static/uploads", exist_ok=True)

# Mount Static Files
app.mount("/static", StaticFiles(directory="static"), name="static")

# Include Routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/user", tags=["user"])
app.include_router(products.router, prefix="/api/v1/products", tags=["products"])
app.include_router(orders.router, prefix="/api/v1/orders", tags=["orders"])
app.include_router(addresses.router, prefix="/api/v1/addresses", tags=["addresses"])
app.include_router(cart.router, prefix="/api/v1/cart", tags=["cart"])
app.include_router(reviews.router, prefix="/api/v1/reviews", tags=["reviews"])
app.include_router(analytics.router, prefix="/api/v1/analytics", tags=["analytics"])
app.include_router(payments.router, prefix="/api/v1/payments", tags=["payments"])
app.include_router(ml.router, prefix="/api", tags=["ml"])
app.include_router(schemes.router, prefix="/api/v1/schemes", tags=["schemes"])

@app.get("/")
def read_root():
    return {"message": "Welcome to MkulimaTrade E-commerce API"}

    from sqlalchemy import select

# --- TEMPORARY SEED ROUTE TO POPULATE LIVE DATABASE ---
@app.get("/api/seed")
async def seed_live_database():
    from app.db.database import AsyncSessionLocal
    from app.db import models
    from decimal import Decimal

    async with AsyncSessionLocal() as db:
        # Check if data already exists
        result = await db.execute(select(models.Product))
        if result.scalars().first():
            return {"message": "Database already has products."}

        # 1. Create a Demo Farmer
        farmer = models.User(
            phone_number="0700111222", full_name="Mokua Farms", 
            password_hash="dummy", role=models.UserRole.FARMER, is_verified=True
        )
        db.add(farmer)
        await db.flush()

        # 2. Create Categories
        cat_produce = models.Category(name="Fresh Produce")
        cat_input = models.Category(name="Farm Inputs")
        db.add_all([cat_produce, cat_input])
        await db.flush()

        # 3. Create Kenyan Products
        products = [
            models.Product(
                seller_id=farmer.user_id, category_id=cat_produce.category_id,
                name="Premium Maize (90kg)", type=models.ProductType.PRODUCE,
                description="High-quality dry maize from Kitale.", price_per_unit=Decimal("3200.00"),
                unit_of_measure="bag", stock_quantity=Decimal("150"), currency="KES",
                is_organic=False, export_ready=True, min_order_quantity=Decimal("10"),
                image_url="https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=600&q=80"
            ),
            models.Product(
                seller_id=farmer.user_id, category_id=cat_produce.category_id,
                name="Organic Hass Avocados", type=models.ProductType.PRODUCE,
                description="Export-grade avocados from Kiambu.", price_per_unit=Decimal("120.00"),
                unit_of_measure="kg", stock_quantity=Decimal("5000"), currency="KES",
                is_organic=True, export_ready=True, min_order_quantity=Decimal("500"),
                image_url="https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=600&q=80"
            ),
            models.Product(
                seller_id=farmer.user_id, category_id=cat_produce.category_id,
                name="AA Coffee Beans", type=models.ProductType.PRODUCE,
                description="Premium AA coffee beans from Nyeri.", price_per_unit=Decimal("680.00"),
                unit_of_measure="kg", stock_quantity=Decimal("1000"), currency="KES",
                is_organic=True, export_ready=True, min_order_quantity=Decimal("100"),
                image_url="https://images.unsplash.com/photo-1559525839-b184a4d698c7?w=600&q=80"
            )
        ]
        db.add_all(products)
        await db.commit()
        return {"message": "Successfully seeded live database with Kenyan products!"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)