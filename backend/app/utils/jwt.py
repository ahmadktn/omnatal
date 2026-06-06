import secrets
import hashlib
from datetime import datetime, timedelta
from typing import Optional, Tuple
from jose import JWTError, jwt
from passlib.context import CryptContext
from app.config import settings

pwd_context = CryptContext(schemes=["argon2", "bcrypt"], default="argon2", deprecated="auto")

ALGORITHM = "HS256"

def hash_password(password: str) -> str:
    """Hash password safely.

    Always pre-hash the UTF-8 password with SHA-256 and then hash the
    resulting hex digest with bcrypt. This avoids bcrypt's 72-byte limit.
    """
    if isinstance(password, bytes):
        password = password.decode("utf-8", errors="ignore")
    prehashed = hashlib.sha256(password.encode("utf-8")).hexdigest()
    return pwd_context.hash(prehashed)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify password against a stored bcrypt hash.

    To remain backward-compatible with any existing hashes that were
    created without pre-hashing, first try verifying the raw password.
    If that fails, verify against the SHA-256 hex pre-hash used for new
    hashes.
    """
    if isinstance(plain_password, bytes):
        plain_password = plain_password.decode("utf-8", errors="ignore")

    try:
        if pwd_context.verify(plain_password, hashed_password):
            return True
    except Exception:
        # ignore and try pre-hash fallback
        pass

    prehashed = hashlib.sha256(plain_password.encode("utf-8")).hexdigest()
    try:
        return pwd_context.verify(prehashed, hashed_password)
    except Exception:
        return False

def create_access_token(user_id: str, role: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
        "type": "access"
    }
    encoded_jwt = jwt.encode(to_encode, settings.JWT_ACCESS_SECRET, algorithm=ALGORITHM)
    return encoded_jwt

def create_refresh_token() -> Tuple[str, str]:
    """Returns (raw_token, hashed_token)"""
    raw_token = secrets.token_urlsafe(64)
    hashed_token = hashlib.sha256(raw_token.encode()).hexdigest()
    return raw_token, hashed_token

def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, settings.JWT_ACCESS_SECRET, algorithms=[ALGORITHM])
        if payload.get("type") != "access":
            return None
        return payload
    except JWTError:
        return None
