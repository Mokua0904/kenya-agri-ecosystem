from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import update
from ..db import models
from ..schemas import address

async def get_user_addresses(db: AsyncSession, user_id: int):
    # ASYNC UPGRADE: Modern SQLAlchemy 2.0 query
    result = await db.execute(
        select(models.Address).filter(models.Address.user_id == user_id)
    )
    return result.scalars().all()

async def create_address(db: AsyncSession, address_in: address.AddressCreate):
    # If this is the default, unset other defaults for this user
    if address_in.is_default:
        # ASYNC UPGRADE: Modern SQLAlchemy 2.0 bulk update
        await db.execute(
            update(models.Address)
            .filter(models.Address.user_id == address_in.user_id)
            .values(is_default=False)
        )
    
    db_address = models.Address(**address_in.model_dump())
    db.add(db_address)
    
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_address)
    return db_address

async def update_address(db: AsyncSession, address_id: int, address_in: address.AddressBase):
    # ASYNC UPGRADE: Fetch the address
    result = await db.execute(
        select(models.Address).filter(models.Address.address_id == address_id)
    )
    db_address = result.scalars().first()
    
    if not db_address:
        return None
    
    # If this is being set as default, unset others for this user
    if address_in.is_default:
        # ASYNC UPGRADE: Modern SQLAlchemy 2.0 bulk update
        await db.execute(
            update(models.Address)
            .filter(models.Address.user_id == db_address.user_id)
            .values(is_default=False)
        )
        
    update_data = address_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_address, field, value)
    
    # ASYNC UPGRADE: Await commit and refresh
    await db.commit()
    await db.refresh(db_address)
    return db_address

async def delete_address(db: AsyncSession, address_id: int):
    # ASYNC UPGRADE: Fetch the address
    result = await db.execute(
        select(models.Address).filter(models.Address.address_id == address_id)
    )
    db_address = result.scalars().first()
    
    if db_address:
        # ASYNC UPGRADE: Await delete and commit
        await db.delete(db_address)
        await db.commit()
    return db_address