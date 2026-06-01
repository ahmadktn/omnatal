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

class SyncPushRequest(BaseModel):
    checkins: List[CheckinSyncItem] = []
    scans: List[ScanSyncItem] = []
    risk_events: List[RiskEventSyncItem] = []

class SyncResponse(BaseModel):
    success: bool
    synced_counts: Dict[str, int]
    last_synced_at: datetime
