from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# DATABASE SQLITE
DATABASE_URL = "sqlite:///./stockify.db"

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False}
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


# MENGAMBIL KONEKSI DATABASE
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()