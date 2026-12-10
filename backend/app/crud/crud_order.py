from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from fastapi import HTTPException
from ..db import models
from ..schemas import order

async def create_order(db: AsyncSession, order_in: order.OrderCreate):
    total_amount = 0
    order_items_to_create = []
    
    # 1. Validate products and calculate total
    for item in order_in.items:
        # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query with row locking
        result = await db.execute(
            select(models.Product).filter(models.Product.product_id == item.product_id).with_for_update()
        )
        db_product = result.scalars().first()
        
        if not db_product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        
        if db_product.stock_quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for product {db_product.name}")
        
        # Deduct stock
        db_product.stock_quantity -= item.quantity
        
        item_total = db_product.price_per_unit * item.quantity
        total_amount += item_total
        
        order_items_to_create.append({
            "product_id": db_product.product_id,
            "seller_id": db_product.seller_id,
            "quantity": item.quantity,
            "price_at_purchase": db_product.price_per_unit
        })

    # 2. Create Order
    db_order = models.Order(
        buyer_id=order_in.buyer_id,
        total_amount=total_amount,
        current_status=models.OrderStatus.PENDING
    )
    db.add(db_order)
    # ASYNC UPGRADE: Await flush to get the order_id
    await db.flush() 

    # 3. Create Order Items
    for item_data in order_items_to_create:
        db_item = models.OrderItem(
            order_id=db_order.order_id,
            **item_data
        )
        db.add(db_item)

    try:
        # ASYNC UPGRADE: Await commit and refresh
        await db.commit()
        await db.refresh(db_order)
        return db_order
    except Exception as e:
        # ASYNC UPGRADE: Await rollback
        await db.rollback()
        raise HTTPException(status_code=500, detail="Order creation failed")

async def get_order(db: AsyncSession, order_id: int):
    result = await db.execute(select(models.Order).filter(models.Order.order_id == order_id))
    return result.scalars().first()

async def get_orders_by_buyer(db: AsyncSession, buyer_id: int):
    result = await db.execute(select(models.Order).filter(models.Order.buyer_id == buyer_id))
    return result.scalars().all()

async def update_order_status(db: AsyncSession, order_id: int, status: models.OrderStatus):
    result = await db.execute(select(models.Order).filter(models.Order.order_id == order_id))
    db_order = result.scalars().first()
    
    if not db_order:
        return None
        
    db_order.current_status = status
    
    # Track status history
    history = models.OrderStatusHistory(order_id=order_id, status=status)
    db.add(history)
    
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_order)
    return db_order

async def delete_order(db: AsyncSession, order_id: int):
    result = await db.execute(select(models.Order).filter(models.Order.order_id == order_id))
    db_order = result.scalars().first()
    
    if db_order:
        # ASYNC UPGRADE: Await delete and commit
        await db.delete(db_order)
        await db.commit()
    return db_order

async def checkout_cart(db: AsyncSession, buyer_id: int, shipping_address_id: int):
    # 1. Fetch cart items
    cart_result = await db.execute(select(models.CartItem).filter(models.CartItem.buyer_id == buyer_id))
    cart_items = cart_result.scalars().all()
    
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    total_amount = 0
    order_items_data = []
    
    try:
        for item in cart_items:
            # ASYNC UPGRADE: Await query with row locking
            product_result = await db.execute(
                select(models.Product).with_for_update().filter(models.Product.product_id == item.product_id)
            )
            product = product_result.scalars().first()
            
            if not product or product.stock_quantity < item.quantity:
                raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name if product else 'Unknown Product'}")
            
            # Deduct stock
            product.stock_quantity -= item.quantity
            
            item_total = product.price_per_unit * item.quantity
            total_amount += item_total
            
            order_items_data.append({
                "product_id": item.product_id,
                "seller_id": product.seller_id,
                "quantity": item.quantity,
                "price_at_purchase": product.price_per_unit
            })

        # 2. Create Order
        db_order = models.Order(
            buyer_id=buyer_id,
            total_amount=total_amount,
            shipping_address_id=shipping_address_id,
            current_status=models.OrderStatus.PENDING
        )
        db.add(db_order)
        # ASYNC UPGRADE: Await flush
        await db.flush()

        # 3. Create Order Items
        for data in order_items_data:
            db_item = models.OrderItem(order_id=db_order.order_id, **data)
            db.add(db_item)

        # 4. Clear Cart
        # ASYNC UPGRADE: Modern SQLAlchemy bulk delete syntax
        await db.execute(delete(models.CartItem).filter(models.CartItem.buyer_id == buyer_id))
        
        # 5. Add Status History
        history = models.OrderStatusHistory(order_id=db_order.order_id, status=models.OrderStatus.PENDING, comments="Order placed via cart checkout")
        db.add(history)

        # ASYNC UPGRADE: Await commit and refresh
        await db.commit()
        await db.refresh(db_order)
        return db_order
    except Exception as e:
        # ASYNC UPGRADE: Await rollback
        await db.rollback()
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail="Checkout failed")