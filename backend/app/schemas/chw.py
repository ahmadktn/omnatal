from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
from uuid import UUID
from datetime import datetime

class PatientListItem(BaseModel):
    id: UUID
    full_name: str
    gestational_week: int
    latest_risk_level: Optional[str] = "green"
    last_check_in: Optional[datetime] = None
    #profile_photo: Optional[str] = None

class ClinicalReadingCreate(BaseModel):
    """Schema for a Community Health Worker to submit a clinical reading for a patient."""
    bp_systolic: Optional[int] = Field(None, description="Systolic blood pressure (mmHg).")
    bp_diastolic: Optional[int] = Field(None, description="Diastolic blood pressure (mmHg).")
    weight_kg: Optional[float] = Field(None, description="Patient weight in kilograms.")
    fundal_height_cm: Optional[float] = Field(None, description="Fundal height measurement in centimeters.")
    fetal_heart_rate: Optional[int] = Field(None, description="Fetal heart rate (beats per minute).")
    proteinuria: Optional[str] = Field(None, description="Proteinuria level (e.g., 'none', 'trace', '1+', etc.).")
    notes: Optional[str] = Field(None, description="Clinical notes or observations.")
    local_id: UUID = Field(..., description="Client-generated UUID for idempotency.")
    client_created_at: datetime = Field(..., description="The actual time the reading was taken on the device.")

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
    kin_relationship: Optional[str] = None
    checkin_preference: Optional[str] = "voice"
    profile_photo: Optional[str] = None
    latest_risk_level: Optional[str]
    phone: Optional[str] = None
    monitors: Optional[Dict[str, str]] = None
    timeline: List[Dict[str, Any]] = [] # Combined checkins, scans, readings
