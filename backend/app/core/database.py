from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from typing import Generator
from app.core.config import settings

# Configure database engine with optimized pooling for enterprise usage (conditional on database type)
if settings.DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        settings.DATABASE_URL,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True
    )
else:
    engine = create_engine(
        settings.DATABASE_URL,
        pool_pre_ping=True,
        pool_size=20,
        max_overflow=10
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Modern SQLAlchemy 2.0 DeclarativeBase
class Base(DeclarativeBase):
    pass

# DB dependency for routes/adapters
def get_db() -> Generator:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
