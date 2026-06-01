# Backend PRD
## Omnatal — Backend Specification
**Version:** 2.0 | **Stack:** FastAPI + PostgreSQL

---

## 1. Core Philosophy

The Omnatal backend is built on three non-negotiable principles:

- **Security first** — we are handling sensitive maternal health data. Every design decision must treat this data as if a woman's safety and privacy depend on it, because it does.
- **Offline-tolerant** — the mobile app works offline. The backend must handle delayed, batched, and out-of-order data arriving from devices that have been offline for hours or days without data loss or corruption.
- **Simple and shippable** — this is a 7-day hackathon. Every architectural choice should be the simplest thing that is correct, secure, and will not collapse under demo conditions.

---

## 2. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Language | Python 3.11+ | Team familiarity, rich ML/AI ecosystem |
| Framework | FastAPI | Async-native, auto docs, Pydantic validation built in |
| ASGI Server | Uvicorn + Gunicorn | Production-grade async server |
| Database | PostgreSQL 16 | Relational integrity for health records |
| ORM | SQLAlchemy 2.0 (async) | Mature, explicit, async support |
| Migrations | Alembic | Clean schema versioning |
| Validation | Pydantic v2 | Strict, performant, native to FastAPI |
| Auth | python-jose (JWT) + passlib (bcrypt) | Industry standard |
| Push Notifications | Expo Push HTTP API (via httpx) | Free, direct to device |
| Async HTTP | httpx | Async-native HTTP client for LLM + Expo calls |
| Logging | Loguru | Clean structured logging |
| Environment Config | pydantic-settings | Validated env vars, fails fast on misconfiguration |
| Hosting | Railway | Fast deployment, managed PostgreSQL |

---

## 3. Project Structure

```
omnatal-backend/
├── app/
│   ├── main.py                   # FastAPI app factory, middleware, router registration
│   ├── config.py                 # pydantic-settings config
│   ├── database.py               # SQLAlchemy async engine + session
│   ├── dependencies.py           # Shared FastAPI dependencies (get_db, get_current_user)
│   │
│   ├── models/                   # SQLAlchemy ORM models
│   │   ├── user.py
│   │   ├── patient.py
│   │   ├── chw.py
│   │   ├── checkin.py
│   │   ├── scan.py
│   │   ├── risk_event.py
│   │   ├── clinical_reading.py
│   │   ├── alert_log.py
│   │   └── device_token.py
│   │
│   ├── schemas/                  # Pydantic request/response schemas
│   │   ├── auth.py
│   │   ├── patient.py
│   │   ├── chw.py
│   │   ├── checkin.py
│   │   ├── scan.py
│   │   ├── risk.py
│   │   ├── sync.py
│   │   └── common.py             # shared response envelope, pagination
│   │
│   ├── routers/                  # FastAPI routers
│   │   ├── auth.py
│   │   ├── patient.py
│   │   ├── checkins.py
│   │   ├── scans.py
│   │   ├── risk.py
│   │   ├── sync.py
│   │   └── chw.py
│   │
│   ├── services/                 # Business logic layer
│   │   ├── auth_service.py
│   │   ├── patient_service.py
│   │   ├── checkin_service.py
│   │   ├── scan_service.py
│   │   ├── risk_service.py
│   │   ├── sync_service.py
│   │   ├── chw_service.py
│   │   ├── llm_service.py        # LLM API calls + prompt management
│   │   └── push_service.py       # Expo push notifications
│   │
│   ├── middleware/
│   │   ├── rate_limit.py
│   │   └── request_logger.py
│   │
│   └── utils/
│       ├── encryption.py         # AES-256-GCM for PII fields
│       ├── jwt.py                # Token creation and verification
│       ├── response.py           # Standard response envelope
│       └── rule_scorer.py        # Offline-capable rule-based risk scorer
│
├── alembic/                      # Database migrations
├── tests/
├── .env
├── requirements.txt
└── Dockerfile
```

---

## 4. Database Design

### 4.1 Design Principles

- All IDs are UUIDs — prevents enumeration attacks
- Every table has `created_at` and `updated_at`
- Soft deletes only via `deleted_at` — health data is never hard deleted
- Sensitive PII fields encrypted at application layer before write
- No raw biometric data ever persisted — only derived metrics
- `client_created_at` on all event tables to preserve original device timestamps for offline sync

### 4.2 SQLAlchemy Models

```python
# app/models/user.py
import uuid
from sqlalchemy import Column, String, Boolean, DateTime, text
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    phone           = Column(String, unique=True, nullable=False)   # encrypted
    email           = Column(String, unique=True, nullable=True)    # encrypted
    password_hash   = Column(String, nullable=False)
    role            = Column(String, nullable=False)                # 'patient' | 'chw'
    is_verified     = Column(Boolean, default=False)
    created_at      = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at      = Column(DateTime(timezone=True), server_default=text("NOW()"), onupdate=text("NOW()"))
    deleted_at      = Column(DateTime(timezone=True), nullable=True)
```

```python
# app/models/patient.py
class PatientProfile(Base):
    __tablename__ = "patient_profiles"

    id                    = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id               = Column(UUID(as_uuid=True), ForeignKey("users.id"), unique=True)
    full_name             = Column(String, nullable=False)          # encrypted
    age                   = Column(Integer, nullable=True)
    gestational_week      = Column(Integer, nullable=False)
    gravida               = Column(Integer, default=0)
    parity                = Column(Integer, default=0)
    prior_pph             = Column(Boolean, default=False)
    prior_preeclampsia    = Column(Boolean, default=False)
    prior_gesta_htn       = Column(Boolean, default=False)
    kin_name              = Column(String, nullable=True)           # encrypted
    kin_phone             = Column(String, nullable=True)           # encrypted
    kin_relationship      = Column(String, nullable=True)
    chw_id                = Column(UUID(as_uuid=True), ForeignKey("chw_profiles.id"), nullable=True)
    checkin_preference    = Column(String, default="voice")
    created_at            = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at            = Column(DateTime(timezone=True), server_default=text("NOW()"))
```

```python
# app/models/checkin.py
class Checkin(Base):
    __tablename__ = "checkins"

    id                          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id                    = Column(UUID(as_uuid=True), unique=True, nullable=False) # idempotency
    patient_id                  = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    source                      = Column(String, nullable=False)    # 'voice' | 'chat'
    symptoms                    = Column(JSONB, nullable=False)
    raw_transcript              = Column(Text, nullable=True)
    gestational_week_at_checkin = Column(Integer, nullable=True)
    client_created_at           = Column(DateTime(timezone=True), nullable=True)
    created_at                  = Column(DateTime(timezone=True), server_default=text("NOW()"))
    synced_at                   = Column(DateTime(timezone=True), server_default=text("NOW()"))
```

```python
# app/models/scan.py
class Scan(Base):
    __tablename__ = "scans"

    id                      = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id                = Column(UUID(as_uuid=True), unique=True, nullable=False)
    patient_id              = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    type                    = Column(String, nullable=False)   # 'fingertip_ppg' | 'pallor'
    result                  = Column(JSONB, nullable=False)
    gestational_week_at_scan = Column(Integer, nullable=True)
    client_created_at       = Column(DateTime(timezone=True), nullable=True)
    created_at              = Column(DateTime(timezone=True), server_default=text("NOW()"))
    synced_at               = Column(DateTime(timezone=True), server_default=text("NOW()"))
```

```python
# app/models/clinical_reading.py
class ClinicalReading(Base):
    __tablename__ = "clinical_readings"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id            = Column(UUID(as_uuid=True), unique=True, nullable=False)
    patient_id          = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    chw_id              = Column(UUID(as_uuid=True), ForeignKey("chw_profiles.id"))
    bp_systolic         = Column(Integer, nullable=True)
    bp_diastolic        = Column(Integer, nullable=True)
    weight_kg           = Column(Numeric(5, 2), nullable=True)
    fundal_height_cm    = Column(Numeric(5, 2), nullable=True)
    fetal_heart_rate    = Column(Integer, nullable=True)
    proteinuria         = Column(String, nullable=True)  # 'none'|'trace'|'plus1'|'plus2'|'plus3'
    notes               = Column(Text, nullable=True)
    client_created_at   = Column(DateTime(timezone=True), nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=text("NOW()"))
    synced_at           = Column(DateTime(timezone=True), server_default=text("NOW()"))
```

### 4.3 Alembic Migration Strategy

- One migration per schema change, never edited after merge
- Migrations run automatically on startup in development
- In production, migrations run as a separate step before server start

### 4.4 Indexes

```sql
CREATE INDEX idx_checkins_patient ON checkins(patient_id, created_at DESC);
CREATE INDEX idx_scans_patient_type ON scans(patient_id, type, created_at DESC);
CREATE INDEX idx_risk_events_patient ON risk_events(patient_id, created_at DESC);
CREATE INDEX idx_risk_events_red ON risk_events(level) WHERE level = 'red';
CREATE INDEX idx_clinical_patient ON clinical_readings(patient_id, created_at DESC);
CREATE INDEX idx_patient_chw ON patient_profiles(chw_id);
CREATE UNIQUE INDEX idx_checkins_local_id ON checkins(local_id);
CREATE UNIQUE INDEX idx_scans_local_id ON scans(local_id);
```

---

## 5. API Design

### 5.1 Principles

- All routes versioned under `/api/v1/`
- All responses use a consistent envelope via a shared Pydantic response model
- FastAPI's automatic OpenAPI docs available at `/docs` (disabled in production)
- HTTP status codes used semantically
- No sensitive data in URL parameters

### 5.2 Standard Response Envelope

```python
# app/schemas/common.py
from pydantic import BaseModel
from typing import Generic, TypeVar, Optional

T = TypeVar("T")

class ApiResponse(BaseModel, Generic[T]):
    success: bool
    data: Optional[T] = None
    error: Optional[ErrorDetail] = None
    meta: Optional[dict] = None

class ErrorDetail(BaseModel):
    code: str
    message: str
    field: Optional[str] = None

# Success helper
def ok(data: T, meta: dict = None) -> ApiResponse[T]:
    return ApiResponse(success=True, data=data, meta=meta)

# Error helper
def fail(code: str, message: str, field: str = None) -> ApiResponse:
    return ApiResponse(success=False, error=ErrorDetail(code=code, message=message, field=field))
```

### 5.3 Endpoint Map

#### Auth
```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout
POST   /api/v1/auth/device-token
```

#### Patient
```
GET    /api/v1/patient/profile
PUT    /api/v1/patient/profile
GET    /api/v1/patient/dashboard
GET    /api/v1/patient/timeline
GET    /api/v1/patient/health-card
```

#### Check-ins
```
POST   /api/v1/checkins
GET    /api/v1/checkins
```

#### Scans
```
POST   /api/v1/scans
GET    /api/v1/scans
```

#### Risk
```
POST   /api/v1/risk/evaluate
GET    /api/v1/risk/latest
GET    /api/v1/risk/history
```

#### Sync
```
POST   /api/v1/sync
GET    /api/v1/sync/pull
```

#### CHW
```
GET    /api/v1/chw/patients
GET    /api/v1/chw/patients/{patient_id}
POST   /api/v1/chw/patients/{patient_id}/readings
GET    /api/v1/chw/patients/{patient_id}/readings
GET    /api/v1/chw/alerts
```

---

## 6. Authentication & Authorization

### 6.1 Token Strategy

```python
# app/utils/jwt.py
from jose import jwt
from datetime import datetime, timedelta

ACCESS_TOKEN_EXPIRE = timedelta(minutes=15)
REFRESH_TOKEN_EXPIRE = timedelta(days=30)

def create_access_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow() + ACCESS_TOKEN_EXPIRE,
        "type": "access"
    }
    return jwt.encode(payload, settings.JWT_ACCESS_SECRET, algorithm="HS256")

def create_refresh_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(64)
    hashed = hashlib.sha256(raw.encode()).hexdigest()
    return raw, hashed  # return raw to client, store hash in DB
```

### 6.2 Auth Dependency

```python
# app/dependencies.py
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer

bearer = HTTPBearer()

async def get_current_user(
    token: str = Depends(bearer),
    db: AsyncSession = Depends(get_db)
) -> User:
    try:
        payload = jwt.decode(token.credentials, settings.JWT_ACCESS_SECRET, algorithms=["HS256"])
        user = await db.get(User, payload["sub"])
        if not user or user.deleted_at:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

def require_role(role: str):
    async def role_guard(current_user: User = Depends(get_current_user)):
        if current_user.role != role:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return role_guard
```

### 6.3 Route Protection Example

```python
# app/routers/checkins.py
@router.post("/", response_model=ApiResponse[CheckinResponse])
async def create_checkin(
    body: CheckinCreate,
    current_user: User = Depends(require_role("patient")),
    db: AsyncSession = Depends(get_db)
):
    ...
```

---

## 7. Pydantic Schemas

```python
# app/schemas/risk.py
from pydantic import BaseModel, Field
from typing import Literal, Optional

class SymptomsInput(BaseModel):
    headache: Literal["none", "mild", "severe"]
    vision: Literal["normal", "blurred", "spots"]
    swelling: Literal["none", "mild", "hands_and_feet", "face"]
    bleeding: Literal["none", "spotting", "heavy"]
    appetite: Literal["normal", "poor", "very_poor"]
    supplements: bool

class FingertipPPGResult(BaseModel):
    bp_systolic_estimate: Optional[int] = Field(None, ge=60, le=220)
    bp_diastolic_estimate: Optional[int] = Field(None, ge=40, le=140)
    hr: Optional[int] = Field(None, ge=40, le=200)
    hrv: Optional[float] = None
    flag: Literal["normal", "elevated", "high"]

class PallorResult(BaseModel):
    level: Literal["normal", "mild_anaemia", "severe_anaemia"]
    confidence: float = Field(ge=0.0, le=1.0)

class RiskEvaluateRequest(BaseModel):
    symptoms: SymptomsInput
    scans: dict
    profile: dict
    history: dict

class RiskEvaluateResponse(BaseModel):
    level: Literal["green", "yellow", "red"]
    explanation: str
    action_card: str
    trigger_sources: list[str]
    confidence_note: str
```

---

## 8. Security

### 8.1 PII Encryption

```python
# app/utils/encryption.py
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
import os, base64

def encrypt(plaintext: str) -> str:
    key = bytes.fromhex(settings.ENCRYPTION_KEY)
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode(), None)
    return base64.b64encode(nonce + ciphertext).decode()

def decrypt(encrypted: str) -> str:
    key = bytes.fromhex(settings.ENCRYPTION_KEY)
    aesgcm = AESGCM(key)
    data = base64.b64decode(encrypted)
    nonce, ciphertext = data[:12], data[12:]
    return aesgcm.decrypt(nonce, ciphertext, None).decode()
```

### 8.2 Rate Limiting

```python
# app/middleware/rate_limit.py
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

# Applied per route
@router.post("/login")
@limiter.limit("5/15minutes")
async def login(request: Request, body: LoginRequest):
    ...
```

| Endpoint | Limit |
|---|---|
| `POST /auth/login` | 5 per 15 minutes per IP |
| `POST /auth/register` | 3 per hour per IP |
| `POST /risk/evaluate` | 20 per hour per user |
| All other endpoints | 100 per minute per user |

### 8.3 Additional Protections

- CORS locked to known app origins via FastAPI `CORSMiddleware`
- `Trusted-Host` middleware to prevent host header injection
- All queries parameterized via SQLAlchemy — no raw SQL with user input
- UUIDs for all IDs — sequential enumeration impossible
- No raw camera frames or images ever accepted by any endpoint
- Stack traces never exposed in production — override FastAPI default exception handler

---

## 9. Offline Sync

### 9.1 Sync Endpoint

```python
# app/schemas/sync.py
class SyncPushRequest(BaseModel):
    checkins: list[CheckinSyncItem] = []
    scans: list[ScanSyncItem] = []
    risk_events: list[RiskEventSyncItem] = []

class CheckinSyncItem(BaseModel):
    local_id: UUID
    client_created_at: datetime
    source: Literal["voice", "chat"]
    symptoms: dict
    raw_transcript: Optional[str] = None
    gestational_week_at_checkin: Optional[int] = None
```

### 9.2 Idempotency Strategy

```python
# app/services/sync_service.py
async def sync_checkins(patient_id: UUID, items: list[CheckinSyncItem], db: AsyncSession):
    for item in items:
        stmt = insert(Checkin).values(
            local_id=item.local_id,
            patient_id=patient_id,
            ...
        ).on_conflict_do_nothing(index_elements=["local_id"])
        await db.execute(stmt)
    await db.commit()
```

Safe to retry the same sync payload any number of times.

### 9.3 Pull Endpoint

```python
GET /api/v1/sync/pull?last_synced_at=2026-05-28T10:00:00Z

# Returns:
{
  "clinical_readings": [...],   # CHW readings added since last_synced_at
  "profile_updates": {}         # Profile changes from CHW side
}
```

---

## 10. Risk Engine Service

```python
# app/services/risk_service.py

SYSTEM_PROMPT = """
You are a clinical risk assessment engine for maternal health.
You assess risk for preeclampsia, postpartum hemorrhage, and gestational hypertension.
You receive structured patient data and return a JSON risk assessment.
Be conservative — when in doubt, escalate the risk level.
Never diagnose. Always recommend professional consultation for yellow and red levels.
Return only valid JSON matching the schema provided. No prose.
"""

async def evaluate_risk(payload: RiskEvaluateRequest) -> RiskEvaluateResponse:
    # Step 1: Rule-based pre-score (always runs, offline-safe)
    pre_score = rule_scorer(payload)

    # Step 2: Skip LLM for clear-cut cases
    if pre_score == "green" and no_elevated_flags(payload):
        return build_green_response(payload)

    # Step 3: Call LLM for ambiguous cases
    try:
        response = await llm_service.call(
            system=SYSTEM_PROMPT,
            user=payload.model_dump_json(),
            timeout=10.0
        )
        return RiskEvaluateResponse(**response)
    except (TimeoutError, LLMError):
        # Step 4: Fall back to rule-based output
        return rule_based_response(pre_score, payload)
```

---

## 11. Push Notification Service

```python
# app/services/push_service.py
import httpx

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

async def send_red_alert(chw_push_token: str, patient_name: str, patient_id: str):
    payload = {
        "to": chw_push_token,
        "title": "Red Alert",
        "body": f"{patient_name} needs immediate attention.",
        "data": {"patientId": patient_id, "riskLevel": "red"},
        "priority": "high",
        "sound": "default"
    }
    async with httpx.AsyncClient() as client:
        response = await client.post(EXPO_PUSH_URL, json=payload)
        return response.json()
```

---

## 12. Configuration

```python
# app/config.py
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Server
    PORT: int = 8000
    ENV: str = "development"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str

    # Auth
    JWT_ACCESS_SECRET: str
    JWT_REFRESH_SECRET: str

    # Encryption
    ENCRYPTION_KEY: str  # 32-byte hex

    # LLM
    LLM_PROVIDER: str     # "openai" | "anthropic"
    LLM_API_KEY: str
    LLM_MODEL: str

    # Expo
    EXPO_ACCESS_TOKEN: str

    # CORS
    ALLOWED_ORIGINS: list[str]

    class Config:
        env_file = ".env"

settings = Settings()
```

---

## 13. Error Handling

```python
# app/main.py
@app.exception_handler(RequestValidationError)
async def validation_error_handler(request, exc):
    first_error = exc.errors()[0]
    return JSONResponse(status_code=422, content={
        "success": False,
        "error": {
            "code": "VALIDATION_ERROR",
            "message": first_error["msg"],
            "field": ".".join(str(x) for x in first_error["loc"])
        }
    })

@app.exception_handler(Exception)
async def generic_error_handler(request, exc):
    logger.error(f"Unhandled error: {exc}", exc_info=True)
    return JSONResponse(status_code=500, content={
        "success": False,
        "error": {
            "code": "INTERNAL_ERROR",
            "message": "Something went wrong. Please try again."
        }
    })
```

| Code | Meaning |
|---|---|
| `VALIDATION_ERROR` | Invalid input shape or value |
| `AUTH_REQUIRED` | No or expired access token |
| `FORBIDDEN` | Authenticated but not authorised |
| `NOT_FOUND` | Resource does not exist |
| `CONFLICT` | Duplicate resource |
| `LLM_ERROR` | AI service failed or timed out |
| `SYNC_PARTIAL` | Some records synced, some failed |
| `INTERNAL_ERROR` | Unexpected server error |

---

## 14. Performance

- Dashboard endpoint target: under 300ms
- All list endpoints paginated (default 20, max 50)
- SQLAlchemy async sessions — no blocking I/O on DB calls
- httpx async client for all external calls (LLM, Expo Push)
- LLM call timeout: 10 seconds, immediate rule-based fallback
- No N+1 queries — use SQLAlchemy `selectinload` for relations

---

## 15. Definition of Done

- [ ] Auth: register, login, refresh, logout with secure token rotation
- [ ] Patient profile create and update
- [ ] Check-in creation and list
- [ ] Scan result submission and list
- [ ] Risk evaluation with LLM + rule-based fallback
- [ ] Batch sync with idempotency via local_id
- [ ] Pull endpoint returns CHW readings since last sync
- [ ] CHW patient list and clinical readings
- [ ] Red Alert push notification to CHW on risk level red
- [ ] All inputs validated via Pydantic schemas
- [ ] Rate limiting on auth endpoints
- [ ] PII encrypted at rest
- [ ] No stack traces in production error responses
- [ ] Deployed to Railway with managed PostgreSQL
- [ ] OpenAPI docs disabled in production
- [ ] All environment variables validated on startup via pydantic-settings
