import uuid
from sqlalchemy import Column, String, DateTime, text, Integer, ForeignKey, Text, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSONB
from app.database import Base, EncryptedString

class Checkin(Base):
    __tablename__ = "checkins"

    id                          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    local_id                    = Column(UUID(as_uuid=True), unique=True, nullable=False)
    patient_id                  = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    source                      = Column(String, nullable=False)    # 'voice' | 'chat'
    symptoms                    = Column(JSONB, nullable=False)
    raw_transcript              = Column(EncryptedString, nullable=True)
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
    notes               = Column(EncryptedString, nullable=True)
    client_created_at   = Column(DateTime(timezone=True), nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=text("NOW()"))
    synced_at           = Column(DateTime(timezone=True), server_default=text("NOW()"))

class AlertLog(Base):
    __tablename__ = "alert_logs"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    patient_id          = Column(UUID(as_uuid=True), ForeignKey("patient_profiles.id"))
    chw_id              = Column(UUID(as_uuid=True), ForeignKey("chw_profiles.id"))
    type                = Column(String, nullable=False)    # 'red_alert' | 'followup'
    status              = Column(String, nullable=False)    # 'sent' | 'failed' | 'acknowledged'
    message             = Column(Text, nullable=True)
    created_at          = Column(DateTime(timezone=True), server_default=text("NOW()"))

class DeviceToken(Base):
    __tablename__ = "device_tokens"

    id                  = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id             = Column(UUID(as_uuid=True), ForeignKey("users.id"))
    token               = Column(String, nullable=False)
    platform            = Column(String, nullable=True)     # 'ios' | 'android' | 'expo'
    created_at          = Column(DateTime(timezone=True), server_default=text("NOW()"))
    updated_at          = Column(DateTime(timezone=True), server_default=text("NOW()"), onupdate=text("NOW()"))
