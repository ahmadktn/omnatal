import uuid
from sqlalchemy import Column, String, DateTime, text, Integer, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.database import Base

class Checkin(Base):
    __tablename__ = "checkins"

    id                          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id                    = Column(UUID(as_uuid=True), unique=True, nullable=False)
    patient_id                  = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    source                      = Column(String, nullable=False)    # 'voice' | 'chat'
    symptoms                    = Column(JSONB, nullable=False)
    raw_transcript              = Column(Text, nullable=True)
    gestational_week_at_checkin = Column(Integer, nullable=True)
    client_created_at           = Column(DateTime(timezone=True), nullable=True)
    created_at                  = Column(DateTime(timezone=True), server_default=text("NOW()"))
    synced_at                   = Column(DateTime(timezone=True), server_default=text("NOW()"))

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

class RiskEvent(Base):
    __tablename__ = "risk_events"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id            = Column(UUID(as_uuid=True), unique=True, nullable=True) # local_id may be null for server-generated
    patient_id          = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    level               = Column(String, nullable=False)    # 'green' | 'yellow' | 'red'
    explanation         = Column(Text, nullable=False)
    action_card         = Column(JSONB, nullable=False)
    trigger_sources     = Column(JSONB, nullable=True)
    client_created_at   = Column(DateTime(timezone=True), nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=text("NOW()"))
