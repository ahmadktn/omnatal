from pydantic import BaseModel, Field
from typing import Literal, Optional, List, Dict, Any
from uuid import UUID
from datetime import datetime

class SymptomsInput(BaseModel):
    """Input structure for patient-reported symptoms."""
    headache: bool = Field(False, description="Presence of severe or persistent headache.")
    vision_blur: bool = Field(False, description="Presence of blurred vision or seeing spots.")
    swelling: bool = Field(False, description="Presence of unusual swelling (edema) in hands or face.")
    bleeding: bool = Field(False, description="Presence of any vaginal bleeding.")
    abdominal_pain: bool = Field(False, description="Presence of severe abdominal pain.")
    reduced_fetal_movement: bool = Field(False, description="Presence of reduced or no fetal movement.")
    fever: bool = Field(False, description="Presence of high fever.")
    difficulty_breathing: bool = Field(False, description="Presence of difficulty breathing or chest pain.")
    fatigue: bool = Field(False, description="Presence of severe fatigue or weakness.")
    notes: Optional[str] = Field(None, description="Optional notes about symptoms.")

class VitalsInput(BaseModel):
    """Input structure for patient vitals."""
    systolic: Optional[int] = Field(None, description="Systolic blood pressure.")
    diastolic: Optional[int] = Field(None, description="Diastolic blood pressure.")
    heart_rate: Optional[int] = Field(None, description="Heart rate (bpm).")

class RiskEvaluateRequest(BaseModel):
    """Request schema for risk evaluation, combining symptoms and scan results."""
    symptoms: SymptomsInput = Field(..., description="Patient-reported symptoms.")
    vitals: Optional[VitalsInput] = Field(None, description="Patient vitals (BP, Heart Rate).")
    ppg_status: Optional[str] = Field("Normal", description="Status result from the rPPG (BP estimation) scan.")
    pallor_status: Optional[str] = Field("Normal", description="Status result from the conjunctival pallor (Anemia) scan.")
    prior_preeclampsia: bool = Field(False, description="Whether the patient has a clinical history of preeclampsia.")
    prior_pph: bool = Field(False, description="Whether the patient has a history of postpartum hemorrhage.")
    gestational_week: int = Field(1, ge=1, le=42, description="The current week of gestation.")

class RiskEvaluateResponse(BaseModel):
    """Response schema for a completed risk evaluation."""
    id: Optional[UUID] = Field(None, description="The unique ID of the risk event.")
    level: Literal["green", "yellow", "red"] = Field(..., description="The calculated risk level.")
    explanation: str = Field(..., description="Clinical reasoning and explanation for the risk level.")
    action_card: Dict[str, Any] = Field(..., description="Structured recommendations and next steps for the patient.")
    trigger_sources: Optional[List[str]] = Field(None, description="List of specific signals that triggered the risk level.")
    risk_score: Optional[int] = Field(None, description="The numeric score calculated by the rule-based engine.")
    confidence_note: Optional[str] = Field(None, description="A note regarding the AI's confidence in this analysis.")
    monitors: Optional[Dict[str, str]] = Field(None, description="Granular risk status for specific conditions (GH, Anemia, PPH).")
    created_at: Optional[datetime] = Field(None, description="The timestamp when this risk event was recorded.")
