from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from typing import AsyncGenerator

# Use aiosqlite for local development (fast, async)
SQLALCHEMY_DATABASE_URL = "sqlite+aiosqlite:///./kisanmitra.db"

# In production, you would swap this to:
# SQLALCHEMY_DATABASE_URL = "postgresql+asyncpg://user:pass@localhost/dbname"

engine = create_async_engine(
    SQLALCHEMY_DATABASE_URL, 
    echo=False, # Set to True if you want to see the SQL queries in the terminal
)

# We use AsyncSessionLocal to create sessions for our API requests
AsyncSessionLocal = async_sessionmaker(
    bind=engine, 
    class_=AsyncSession, 
    expire_on_commit=False
)

class Base(DeclarativeBase):
    pass

# This dependency will be injected into our FastAPI routes
async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        yield session