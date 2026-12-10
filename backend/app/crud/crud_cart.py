from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ..db import models
from ..schemas import cart

async def get_cart_items(db: AsyncSession, buyer_id: int):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(
        select(models.CartItem).filter(models.CartItem.buyer_id == buyer_id)
    )
    return result.scalars().all()

async def add_to_cart(db: AsyncSession, item_in: cart.CartItemCreate):
    # Check if item already in cart
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(
        select(models.CartItem).filter(
            models.CartItem.buyer_id == item_in.buyer_id,
            models.CartItem.product_id == item_in.product_id
        )
    )
    db_item = result.scalars().first()
    
    if db_item:
        db_item.quantity += item_in.quantity
    else:
        db_item = models.CartItem(**item_in.model_dump())
        db.add(db_item)
    
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_item)
    return db_item

async def remove_from_cart(db: AsyncSession, cart_item_id: int):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(
        select(models.CartItem).filter(models.CartItem.cart_item_id == cart_item_id)
    )
    db_item = result.scalars().first()
    
    if db_item:
        # ASYNC UPGRADE: Await delete and commit
        await db.delete(db_item)
        await db.commit()
        
    return db_item