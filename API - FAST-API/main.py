from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext


# =========================
# FASTAPI
# =========================

app = FastAPI(title="Stockify API")


# =========================
# CORS
# =========================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# JWT CONFIGURATION
# =========================

SECRET_KEY = "rahasia_super_aman_ganti_dengan_key_acak"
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
        "hashed_password": (
            "$2b$12$CIbJ.ODZfx3Q/iimd6jhaOZWTrlcRjfR2ZHGe2GaW1Jkksl2BhOXq"
        ),
        "role": "admin",
    }
}


# =========================
# DATABASE ITEM
# =========================

items_db = {}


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
    current_user: dict = Depends(get_current_user)
):

    if item_id in items_db:
        raise HTTPException(
            status_code=409,
            detail="Barang dengan ID tersebut sudah ada"
        )

    items_db[item_id] = item.model_dump()

    return {
        "message": "Barang berhasil ditambahkan",
        "item_id": item_id,
        "item": items_db[item_id]
    }


# =========================
# READ ALL ITEMS
# =========================

@app.get("/items")
async def read_all_items():

    return {
        "items": [
            {
                "item_id": item_id,
                "item": item
            }
            for item_id, item in items_db.items()
        ]
    }


# =========================
# READ ONE ITEM
# =========================

@app.get("/items/{item_id}")
async def read_item(item_id: int):

    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    return {
        "item_id": item_id,
        "item": items_db[item_id]
    }


# =========================
# UPDATE ITEM
# =========================

@app.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item: Item,
    current_user: dict = Depends(get_current_user)
):

    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    items_db[item_id] = item.model_dump()

    return {
        "message": "Barang berhasil diperbarui",
        "item_id": item_id,
        "item": items_db[item_id]
    }


# =========================
# DELETE ITEM
# =========================

@app.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    current_user: dict = Depends(get_current_user)
):

    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="Barang tidak ditemukan"
        )

    deleted_item = items_db.pop(item_id)

    return {
        "message": "Barang berhasil dihapus",
        "item_id": item_id,
        "deleted_item": deleted_item
    }