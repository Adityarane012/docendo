import os
import redis.asyncio as aioredis
from contextlib import asynccontextmanager
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base

# ── SQL Database ──────────────────────────────────────────────────────────────

raw_db_url = os.getenv("DATABASE_URL")

if raw_db_url and ("postgres" in raw_db_url or "supabase" in raw_db_url):
    if raw_db_url.startswith("postgres://"):
        raw_db_url = raw_db_url.replace("postgres://", "postgresql+asyncpg://", 1)
    elif raw_db_url.startswith("postgresql://"):
        raw_db_url = raw_db_url.replace("postgresql://", "postgresql+asyncpg://", 1)

    DATABASE_URL = raw_db_url
    engine = create_async_engine(
        DATABASE_URL,
        pool_size=10,
        max_overflow=20,
        pool_recycle=1800,
        pool_pre_ping=True,
        echo=False,
    )
else:
    DATABASE_URL = "sqlite+aiosqlite:///docendo_fallback.db"
    engine = create_async_engine(DATABASE_URL, echo=False)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)

Base = declarative_base()


async def get_db():
    """Dependency generator to get an async database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# ── Redis (Upstash-compatible) ────────────────────────────────────────────────

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")

# Module-level connection pool – created once, reused across requests.
# decode_responses=True so we get str back instead of bytes.
redis_client: aioredis.Redis = aioredis.from_url(
    REDIS_URL,
    encoding="utf-8",
    decode_responses=True,
    socket_connect_timeout=3,
)


async def get_redis() -> aioredis.Redis:
    """Return the shared Redis client. Caller must NOT close it."""
    return redis_client


async def close_redis():
    """Gracefully close the Redis connection pool on app shutdown."""
    await redis_client.aclose()
