import hashlib
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status
from app.models.user_patient import User, PatientProfile, CHWProfile, RefreshToken
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, RefreshRequest, LogoutRequest
from app.utils.jwt import hash_password, verify_password, create_access_token, create_refresh_token
from app.config import settings

class AuthService:
    async def _get_user_by_phone(self, phone: str, db: AsyncSession) -> User | None:
        """Find a user by phone using a deterministic blind index.

        Computes SHA-256 hex of the phone and queries `phone_hash` first for
        efficient lookups. Falls back to decrypt-and-compare for existing
        rows that may not have a `phone_hash` populated.
        """
        phone_hash = hashlib.sha256(phone.encode("utf-8")).hexdigest()
        result = await db.execute(select(User).where(User.phone_hash == phone_hash))
        user = result.scalar_one_or_none()
        if user:
            # double-check decrypted value matches (defense in depth)
            try:
                if user.phone == phone:
                    return user
            except Exception:
                pass

        # Fallback: scan decrypted values for backwards compatibility
        result = await db.execute(select(User))
        users = result.scalars().all()
        for u in users:
            if u.phone == phone:
                return u
        return None

    async def register(self, data: RegisterRequest, db: AsyncSession) -> User:
        # Check if user already exists
        # Note: phone is encrypted in DB, so we need to be careful with searches
        # However, our EncryptedString handles this if we use the same key
        # Actually, AES-GCM is non-deterministic (uses nonce), so simple equality search on encrypted fields won't work 
        # unless we use a deterministic encryption or a searchable hash.
        # PRD says phone is unique. 
        # For simplicity in this hackathon, we'll assume the phone check is handled or we use deterministic encryption for the lookup.
        # Wait, if I use EncryptedString, the filter might fail if it's non-deterministic.
        # Let's re-examine EncryptedString in app/models/user_patient.py
        
        # TO-DO: For a real app, use a blind index (hash) for unique lookups of encrypted fields.
        # For now, let's try a simple select.
        
        existing = await self._get_user_by_phone(data.phone, db)
        if existing:
            raise HTTPException(status_code=400, detail="Phone number already registered")

        phone_hash = hashlib.sha256(data.phone.encode("utf-8")).hexdigest()
        user = User(
            phone=data.phone,
            phone_hash=phone_hash,
            password_hash=hash_password(data.password),
            role=data.role
        )
        db.add(user)
        await db.flush() # Get user.id

        if data.role == "patient":
            profile = PatientProfile(
                user_id=user.id,
                full_name=data.full_name,
                age=data.age,
                gestational_week=data.gestational_week or 1,
                gravida=data.gravida or 0,
                parity=data.parity or 0
            )
            db.add(profile)
        elif data.role == "chw":
            profile = CHWProfile(
                user_id=user.id,
                full_name=data.full_name,
                employee_id=data.employee_id,
                facility_name=data.facility_name
            )
            db.add(profile)
        
        await db.commit()
        await db.refresh(user)
        return user

    async def login(self, data: LoginRequest, db: AsyncSession) -> TokenResponse:
        user = await self._get_user_by_phone(data.phone, db)

        if not user or not verify_password(data.password, user.password_hash):
            raise HTTPException(status_code=401, detail="Invalid phone number or password")

        access_token = create_access_token(user.id, user.role)
        raw_refresh, hashed_refresh = create_refresh_token()

        refresh_token_entry = RefreshToken(
            user_id=user.id,
            token_hash=hashed_refresh,
            expires_at=datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        db.add(refresh_token_entry)
        await db.commit()

        return TokenResponse(
            access_token=access_token,
            refresh_token=raw_refresh,
            role=user.role,
            user_id=user.id
        )

    async def refresh_tokens(self, data: RefreshRequest, db: AsyncSession) -> TokenResponse:
        token_hash = hashlib.sha256(data.refresh_token.encode()).hexdigest()
        result = await db.execute(
            select(RefreshToken, User)
            .join(User, RefreshToken.user_id == User.id)
            .where(RefreshToken.token_hash == token_hash, RefreshToken.revoked_at == None)
        )
        entry = result.first()

        if not entry:
            raise HTTPException(status_code=401, detail="Invalid refresh token")
        
        refresh_token_entry, user = entry

        if refresh_token_entry.expires_at < datetime.utcnow():
            raise HTTPException(status_code=401, detail="Refresh token expired")

        # Rotate tokens: revoke old, create new
        refresh_token_entry.revoked_at = datetime.utcnow()
        
        access_token = create_access_token(user.id, user.role)
        raw_refresh, hashed_refresh = create_refresh_token()

        new_refresh_entry = RefreshToken(
            user_id=user.id,
            token_hash=hashed_refresh,
            expires_at=datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
        )
        db.add(new_refresh_entry)
        await db.commit()

        return TokenResponse(
            access_token=access_token,
            refresh_token=raw_refresh,
            role=user.role,
            user_id=user.id
        )

    async def logout(self, data: LogoutRequest, db: AsyncSession):
        token_hash = hashlib.sha256(data.refresh_token.encode()).hexdigest()
        result = await db.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        )
        refresh_token_entry = result.scalar_one_or_none()

        if refresh_token_entry:
            refresh_token_entry.revoked_at = datetime.utcnow()
            await db.commit()
        
        return {"success": True}

auth_service = AuthService()
