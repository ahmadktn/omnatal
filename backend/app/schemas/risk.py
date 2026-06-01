from pydantic import BaseModel, Field
from typing import Literal, Optional, List, Dict, Any

class SymptomsInput(BaseModel):
    headache: bool = False
    vision_blur: bool = False
    swelling: bool = False
    bleeding: bool = False

class RiskEvaluateRequest(BaseModel):
    symptoms: SymptomsInput
    ppg_status: Optional[str] = "Normal"
    pallor_status: Optional[str] = "Normal"
    prior_preeclampsia: bool = False
    gestational_week: int = 1

class RiskEvaluateResponse(BaseModel):
    level: Literal["green", "yellow", "red"]
    explanation: str
    action_card: Dict[str, Any]
    trigger_sources: Optional[List[str]] = None
    risk_score: Optional[int] = None
    confidence_note: Optional[str] = None
