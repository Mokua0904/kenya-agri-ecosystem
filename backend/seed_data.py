import asyncio
from decimal import Decimal
from app.db.database import AsyncSessionLocal
from app.db import models

async def seed():
    async with AsyncSessionLocal() as db:
        print("Seeding database...")
        
        # 1. Create a Farmer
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

        # 3. Create Products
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
            ),
            models.Product(
                seller_id=farmer.user_id, category_id=cat_produce.category_id,
                name="Purple Tea Leaves", type=models.ProductType.PRODUCE,
                description="Fresh purple tea leaves from the Rift Valley.", price_per_unit=Decimal("250.00"),
                unit_of_measure="kg", stock_quantity=Decimal("800"), currency="KES",
                is_organic=True, export_ready=False, min_order_quantity=Decimal("50"),
                image_url="https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?w=600&q=80"
            ),
            models.Product(
                seller_id=farmer.user_id, category_id=cat_input.category_id,
                name="Organic NPK Fertilizer", type=models.ProductType.INPUT,
                description="100% organic fertilizer for maize and vegetables.", price_per_unit=Decimal("1500.00"),
                unit_of_measure="bag", stock_quantity=Decimal("200"), currency="KES",
                is_organic=True, export_ready=False, min_order_quantity=Decimal("5"),
                image_url="https://images.unsplash.com/photo-1585314831972-22d193251071?w=600&q=80"
            )
        ]
        db.add_all(products)
        
        await db.commit()
        print(" Database seeded successfully! You can now browse the marketplace.")

if __name__ == "__main__":
    asyncio.run(seed())