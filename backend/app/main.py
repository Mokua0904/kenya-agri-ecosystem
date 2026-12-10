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

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)