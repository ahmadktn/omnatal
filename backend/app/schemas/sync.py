from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Literal
from uuid import UUID
from datetime import datetime

class CheckinSyncItem(BaseModel):
    local_id: UUID
    client_created_at: datetime
    source: Literal["voice", "chat"]
    symptoms: Dict[str, Any]
    raw_transcript: Optional[str] = None
    gestational_week_at_checkin: Optional[int] = None

class ScanSyncItem(BaseModel):
    local_id: UUID
    client_created_at: datetime
    type: Literal["fingertip_ppg", "pallor"]
    result: Dict[str, Any]
    gestational_week_at_scan: Optional[int] = None

class RiskEventSyncItem(BaseModel):
    local_id: Optional[UUID] = None
    client_created_at: datetime
    level: Literal["green", "yellow", "red"]
    explanation: str
    action_card: Dict[str, Any]
    trigger_sources: Optional[List[str]] = None

class ClinicalReadingPushItem(BaseModel):
    local_id: UUID
    patient_id: UUID
    bp_systolic: Optional[int]
    bp_diastolic: Optional[int]
    weight_kg: Optional[float]
    fundal_height_cm: Optional[float]
    fetal_heart_rate: Optional[int]
    proteinuria: Optional[str]
    notes: Optional[str]
    client_created_at: datetime

class SyncPushRequest(BaseModel):
    checkins: List[CheckinSyncItem] = []
    scans: List[ScanSyncItem] = []
    risk_events: List[RiskEventSyncItem] = []
    clinical_readings: List[ClinicalReadingPushItem] = []

class SyncResponse(BaseModel):
    success: bool
    synced_counts: Dict[str, int]
    last_synced_at: datetime

class ClinicalReadingSyncItem(BaseModel):
    id: UUID
    patient_id: UUID
    chw_id: UUID
    bp_systolic: Optional[int]
    bp_diastolic: Optional[int]
    weight_kg: Optional[float]
    fundal_height_cm: Optional[float]
    fetal_heart_rate: Optional[int]
    proteinuria: Optional[str]
    notes: Optional[str]
    created_at: datetime

class SyncPullResponse(BaseModel):
    clinical_readings: List[ClinicalReadingSyncItem] = []
    scans: List[ScanSyncItem] = []
    checkins: List[CheckinSyncItem] = []
    latest_risk_level: str = "green"
    server_time: datetime
