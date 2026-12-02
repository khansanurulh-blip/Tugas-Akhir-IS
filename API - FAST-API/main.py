import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from database import engine, Base, get_db
import models


# =========================
# FASTAPI
# =========================

app = FastAPI(title="Stockify API")

Base.metadata.create_all(bind=engine)


# =========================
# CORS
# =========================
load_dotenv()

FRONTEND_URL = os.getenv("FRONTEND_URL")

allowed_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

if FRONTEND_URL:
    allowed_origins.append(FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)



# =========================
# JWT CONFIGURATION
# =========================

load_dotenv()

SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    raise RuntimeError("SECRET_KEY belum ditemukan di file .env")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")

if not ADMIN_PASSWORD:
    raise RuntimeError("ADMIN_PASSWORD belum ditemukan di file .env")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30


# =========================
# PASSWORD HASH
# =========================

pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

security = HTTPBearer()


# =========================
# MODEL ITEM
# =========================

class Item(BaseModel):
    name: str
    stok: int = 0
    description: str = ""
    price: float = 0


# =========================
# MODEL LOGIN
# =========================

class LoginRequest(BaseModel):
    username: str
    password: str


# =========================
# DATABASE USER
# =========================

users_db = {
    "admin": {
        "username": "admin",
        "hashed_password": pwd_context.hash(ADMIN_PASSWORD),
        "role": "admin",
    }
}


# =========================
# VERIFY PASSWORD
# =========================

def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    try:
        return pwd_context.verify(
            plain_password,
            hashed_password
        )
    except Exception:
        return False


# =========================
# CREATE TOKEN
# =========================

def create_access_token(data: dict):
    to_encode = data.copy()

    expire = (
        datetime.now(timezone.utc)
        + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    to_encode.update({"exp": expire})

    return jwt.encode(
        to_encode,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


# =========================
# AUTHENTICATION
# =========================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token tidak valid atau telah kedaluwarsa",
        headers={"WWW-Authenticate": "Bearer"},
    )

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        username = payload.get("sub")
        role = payload.get("role")

        if not username or not role:
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    user = users_db.get(username)

    if user is None:
        raise credentials_exception

    return user


# =========================
# ROOT
# =========================

@app.get("/")
async def root():
    return {
        "message": "Stockify API is running",
        "authentication": "JWT",
        "status": "success"
    }


# =========================
# LOGIN
# =========================

@app.post("/login")
async def login(request: LoginRequest):

    user = users_db.get(request.username)

    if user is None:
        raise HTTPException(
            status_code=401,
            detail="Username atau password salah"
        )

    password_valid = verify_password(
        request.password,
        user["hashed_password"]
    )

    if not password_valid:
        raise HTTPException(
            status_code=401,
            detail="Username atau password salah"
        )

    access_token = create_access_token({
        "sub": user["username"],
        "role": user["role"]
    })

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# =========================
# CHECK USER
# =========================

@app.get("/me")
async def get_me(
    current_user: dict = Depends(get_current_user)
):
    return {
        "username": current_user["username"],
        "role": current_user["role"]
    }


# =========================
# CREATE ITEM
# =========================

@app.post("/items/{item_id}")
async def create_item(
    item_id: int,
    item: Item,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    existing_item = db.query(models.ItemDB).filter(
        models.ItemDB.id == item_id
    ).first()

    if existing_item:
        raise HTTPException(
            status_code=409,
            detail="Barang dengan ID tersebut sudah ada"
        )

    new_item = models.ItemDB(
        id=item_id,
        name=item.name,
        stok=item.stok,
        description=item.description,
        price=item.price
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return {
        "message": "Barang berhasil ditambahkan",
        "item_id": new_item.id,
        "item": {
            "name": new_item.name,
            "stok": new_item.stok,
            "description": new_item.description,
            "price": new_item.price
        }
    }


# =========================
# READ ALL ITEMS
# =========================

@app.get("/items")
async def read_all_items(
    db: Session = Depends(get_db)
):

    items = db.query(models.ItemDB).all()

    return {
        "items": [
            {
                "item_id": item.id,
                "item": {
                    "name": item.name,
                    "stok": item.stok,
                    "description": item.description,
                    "price": item.price
                }
            }
            for item in items
        ]
    }


# =========================
# READ ONE ITEM
# =========================

@app.get("/items/{item_id}")
async def read_item(
    item_id: int,
    db: Session = Depends(get_db)
):

    item = db.query(models.ItemDB).filter(
        models.ItemDB.id == item_id
    ).first()

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    return {
        "item_id": item.id,
        "item": {
            "name": item.name,
            "stok": item.stok,
            "description": item.description,
            "price": item.price
        }
    }


# =========================
# UPDATE ITEM
# =========================

@app.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item: Item,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    existing_item = db.query(models.ItemDB).filter(
        models.ItemDB.id == item_id
    ).first()

    if existing_item is None:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    existing_item.name = item.name
    existing_item.stok = item.stok
    existing_item.description = item.description
    existing_item.price = item.price

    db.commit()
    db.refresh(existing_item)

    return {
        "message": "Barang berhasil diperbarui",
        "item_id": existing_item.id,
        "item": {
            "name": existing_item.name,
            "stok": existing_item.stok,
            "description": existing_item.description,
            "price": existing_item.price
        }
    }


# =========================
# DELETE ITEM
# =========================

@app.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    item = db.query(models.ItemDB).filter(
        models.ItemDB.id == item_id
    ).first()

    if item is None:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    deleted_item = {
        "name": item.name,
        "stok": item.stok,
        "description": item.description,
        "price": item.price
    }

    db.delete(item)
    db.commit()

    return {
        "message": "Barang berhasil dihapus",
        "item_id": item_id,
        "deleted_item": deleted_item
    }
