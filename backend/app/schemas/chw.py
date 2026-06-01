from pydantic import BaseModel
from typing import List, Optional, Any, Dict
from uuid import UUID
from datetime import datetime

class PatientListItem(BaseModel):
    id: UUID
    full_name: str
    gestational_week: int
    latest_risk_level: Optional[str] = "green"

class ClinicalReadingCreate(BaseModel):
    bp_systolic: Optional[int] = None
    bp_diastolic: Optional[int] = None
    weight_kg: Optional[float] = None
    fundal_height_cm: Optional[float] = None
    fetal_heart_rate: Optional[int] = None
    proteinuria: Optional[str] = None
    notes: Optional[str] = None
    local_id: UUID
    client_created_at: datetime

class ClinicalReadingResponse(BaseModel):
    id: UUID
    local_id: UUID
    patient_id: UUID
    chw_id: UUID
    bp_systolic: Optional[int]
    bp_diastolic: Optional[int]
    weight_kg: Optional[float]
    fundal_height_cm: Optional[float]
    fetal_heart_rate: Optional[int]
    proteinuria: Optional[str]
    notes: Optional[str]
    client_created_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True

class PatientDetailResponse(BaseModel):
    id: UUID
    full_name: str
    age: Optional[int]
    gestational_week: int
    gravida: int
    parity: int
    prior_pph: bool
    prior_preeclampsia: bool
    prior_gesta_htn: bool
    kin_name: Optional[str]
    kin_phone: Optional[str]
    latest_risk_level: Optional[str]
    timeline: List[Dict[str, Any]] = [] # Combined checkins, scans, readings
