import uuid
from sqlalchemy import Column, String, Boolean, DateTime, text, Integer, ForeignKey, JSON, Numeric, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from sqlalchemy.types import TypeDecorator
from app.database import Base
from app.utils.encryption import encrypt, decrypt

class EncryptedString(TypeDecorator):
    """Automatically encrypts and decrypts strings for storage."""
    impl = String
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is not None:
            return encrypt(value)
        return value

    def process_result_value(self, value, dialect):
        if value is not None:
            return decrypt(value)
        return value

class User(Base):
    __tablename__ = "users"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    phone           = Column(EncryptedString, unique=True, nullable=False)
    email           = Column(EncryptedString, unique=True, nullable=True)
    password_hash   = Column(String, nullable=False)
    role            = Column(String, nullable=False)                # 'patient' | 'chw'
    is_verified     = Column(Boolean, default=False)
    created_at      = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at      = Column(DateTime(timezone=True), server_default=text("NOW()"), onupdate=text("NOW()"))
    deleted_at      = Column(DateTime(timezone=True), nullable=True)

class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id                    = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id               = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True)
    full_name             = Column(EncryptedString, nullable=False)
    age                   = Column(Integer, nullable=True)
    gestational_week      = Column(Integer, nullable=False)
    gravida               = Column(Integer, default=0)
    parity                = Column(Integer, default=0)
    prior_pph             = Column(Boolean, default=False)
    prior_preeclampsia    = Column(Boolean, default=False)
    prior_gesta_htn       = Column(Boolean, default=False)
    kin_name              = Column(EncryptedString, nullable=True)
    kin_phone             = Column(EncryptedString, nullable=True)
    kin_relationship      = Column(String, nullable=True)
    chw_id                = Column(UUID(as_uuid=True), ForeignKey("chw_profiles.id"), nullable=True)
    checkin_preference    = Column(String, default="voice")
    created_at            = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at            = Column(DateTime(timezone=True), server_default=text("NOW()"), onupdate=text("NOW()"))

class CHWProfile(Base):
    __tablename__ = "chw_profiles"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id         = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True)
    full_name       = Column(EncryptedString, nullable=False)
    employee_id     = Column(String, unique=True, nullable=True)
    coverage_area   = Column(String, nullable=True)
    created_at      = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at      = Column(DateTime(timezone=True), server_default=text("NOW()"), onupdate=text("NOW()"))

class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id     = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    token_hash  = Column(String, unique=True, nullable=False, index=True)
    expires_at  = Column(DateTime(timezone=True), nullable=False)
    created_at  = Column(DateTime(timezone=True), server_default=text("NOW()"))
    revoked_at  = Column(DateTime(timezone=True), nullable=True)
