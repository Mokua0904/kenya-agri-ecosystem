from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from ..db import models
from ..schemas import review

async def get_product_reviews(db: AsyncSession, product_id: int):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(
        select(models.Review).filter(models.Review.product_id == product_id)
    )
    return result.scalars().all()

async def create_review(db: AsyncSession, review_in: review.ReviewCreate):
    db_review = models.Review(**review_in.model_dump(exclude={"reviewer_name"}))
    db.add(db_review)
    
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_review)
    return db_review