from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import or_, func
from typing import Optional, List
from ..db import models
from ..schemas import product

async def get_product(db: AsyncSession, product_id: int):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(select(models.Product).filter(models.Product.product_id == product_id))
    db_product = result.scalars().first()
    
    if db_product:
        stats_result = await db.execute(
            select(
                func.avg(models.Review.rating).label("avg_rating"),
                func.count(models.Review.review_id).label("count")
            ).filter(models.Review.product_id == product_id)
        )
        stats = stats_result.first()
        
        db_product.average_rating = float(stats.avg_rating) if stats and stats.avg_rating else 0.0
        db_product.review_count = stats.count if stats and stats.count else 0
        
    return db_product

async def get_product_by_uuid(db: AsyncSession, product_uuid: str):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(select(models.Product).filter(models.Product.product_uuid == product_uuid))
    db_product = result.scalars().first()
    
    if db_product:
        stats_result = await db.execute(
            select(
                func.avg(models.Review.rating).label("avg_rating"),
                func.count(models.Review.review_id).label("count")
            ).filter(models.Review.product_id == db_product.product_id)
        )
        stats = stats_result.first()
        
        db_product.average_rating = float(stats.avg_rating) if stats and stats.avg_rating else 0.0
        db_product.review_count = stats.count if stats and stats.count else 0
        
    return db_product

async def get_products(
    db: AsyncSession, 
    skip: int = 0, 
    limit: int = 100, 
    q: Optional[str] = None, 
    category_id: Optional[int] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_rating: Optional[int] = None,
    farming_method: Optional[str] = None,
    sort_by: Optional[str] = "newest"
):
    query = select(models.Product).filter(models.Product.is_active == True)
    
    # Filtering logic
    if q:
        query = query.filter(or_(models.Product.name.ilike(f"%{q}%"), models.Product.description.ilike(f"%{q}%")))
    if category_id:
        query = query.filter(models.Product.category_id == category_id)
    if min_price is not None:
        query = query.filter(models.Product.price_per_unit >= min_price)
    if max_price is not None:
        query = query.filter(models.Product.price_per_unit <= max_price)
    if farming_method:
        query = query.filter(models.Product.farming_method.ilike(f"%{farming_method}%"))
    if min_rating is not None and min_rating > 0:
        # Group reviews by product_id and filter where avg(rating) >= min_rating
        rating_subquery = select(
            models.Review.product_id
        ).group_by(
            models.Review.product_id
        ).having(
            func.avg(models.Review.rating) >= min_rating
        ).subquery()
        query = query.filter(models.Product.product_id.in_(select(rating_subquery.c.product_id)))
        
    # ASYNC UPGRADE: Get total count using func.count() and subquery
    count_query = select(func.count()).select_from(query.subquery())
    total_count_result = await db.execute(count_query)
    total_count = total_count_result.scalar() or 0

    # Join for ratings if needed for filtering/display
    if sort_by == "price_asc":
        query = query.order_by(models.Product.price_per_unit.asc())
    elif sort_by == "price_desc":
        query = query.order_by(models.Product.price_per_unit.desc())
    elif sort_by == "score":
        # Group reviews by product_id to get average rating
        rating_sort_sub = select(
            models.Review.product_id,
            func.avg(models.Review.rating).label("avg_rating")
        ).group_by(models.Review.product_id).subquery()
        
        # Outer join and order by avg_rating desc, defaulting no reviews to 0.0
        query = query.outerjoin(rating_sort_sub, models.Product.product_id == rating_sort_sub.c.product_id) \
                     .order_by(func.coalesce(rating_sort_sub.c.avg_rating, 0.0).desc())
    else:
        query = query.order_by(models.Product.created_at.desc())

    # ASYNC UPGRADE: Fetch items
    query = query.offset(skip).limit(limit)
    items_result = await db.execute(query)
    items = items_result.scalars().all()
    
    # Calculate ratings for each item in the results
    for item in items:
        stats_result = await db.execute(
            select(
                func.avg(models.Review.rating).label("avg_rating"),
                func.count(models.Review.review_id).label("count")
            ).filter(models.Review.product_id == item.product_id)
        )
        stats = stats_result.first()
        
        item.average_rating = float(stats.avg_rating) if stats and stats.avg_rating else 0.0
        item.review_count = stats.count if stats and stats.count else 0

    return items, total_count

async def create_product(db: AsyncSession, product_in: product.ProductCreate):
    db_product = models.Product(**product_in.model_dump(exclude={"average_rating", "review_count"}))
    db.add(db_product)
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_product)
    return db_product

async def update_product(db: AsyncSession, product_id: int, product_in: product.ProductUpdate):
    # ASYNC UPGRADE: Fetch product
    result = await db.execute(select(models.Product).filter(models.Product.product_id == product_id))
    db_product = result.scalars().first()
    
    if not db_product:
        return None
        
    update_data = product_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_product, field, value)
        
    await db.commit()
    await db.refresh(db_product)
    return db_product

async def delete_product(db: AsyncSession, product_id: int):
    # ASYNC UPGRADE: Fetch product
    result = await db.execute(select(models.Product).filter(models.Product.product_id == product_id))
    db_product = result.scalars().first()
    
    if db_product:
        # ASYNC UPGRADE: Await delete and commit
        await db.delete(db_product)
        await db.commit()
    return db_product