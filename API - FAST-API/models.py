from sqlalchemy import Column, Integer, String, Float
from database import Base


class ItemDB(Base):
    __tablename__ = "items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    stok = Column(Integer, default=0)
    description = Column(String, default="")
    price = Column(Float, default=0)