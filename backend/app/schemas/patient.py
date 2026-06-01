from pydantic import BaseModel, Field
from typing import Optional
from uuid import UUID

class PatientProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    age: Optional[int] = None
    gestational_week: Optional[int] = None
    gravida: Optional[int] = None
    parity: Optional[int] = None
    prior_pph: Optional[bool] = None
    prior_preeclampsia: Optional[bool] = None
    prior_gesta_htn: Optional[bool] = None
    kin_name: Optional[str] = None
    kin_phone: Optional[str] = None
    kin_relationship: Optional[str] = None
    checkin_preference: Optional[str] = None

class PatientProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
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
    kin_relationship: Optional[str]
    chw_id: Optional[UUID]
    checkin_preference: str

    class Config:
        from_attributes = True
