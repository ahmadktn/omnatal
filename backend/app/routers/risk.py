from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.risk import RiskEvaluateRequest, RiskEvaluateResponse
from app.services.risk_service import risk_service
from app.dependencies import get_current_user
from app.models.user_patient import User
from sqlalchemy import select
from app.models.events import RiskEvent
from typing import List

router = APIRouter()

@router.post("/evaluate", response_model=RiskEvaluateResponse)
async def evaluate_risk(
    body: RiskEvaluateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.user_patient import PatientProfile
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    
    patient_id = profile.id if profile else None
    return await risk_service.evaluate_risk(body, db=db, patient_id=patient_id)

@router.get("/latest", response_model=RiskEvaluateResponse)
async def get_latest_risk(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # This would typically fetch the latest RiskEvent from DB
    from app.models.user_patient import PatientProfile
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        return None
        
    result = await db.execute(
        select(RiskEvent)
        .where(RiskEvent.patient_id == profile.id)
        .order_by(RiskEvent.created_at.desc())
        .limit(1)
    )
    latest = result.scalar_one_or_none()
    
    if not latest:
        return None
        
    return RiskEvaluateResponse(
        level=latest.level,
        explanation=latest.explanation,
        action_card=latest.action_card,
        trigger_sources=latest.trigger_sources
    )

@router.get("/history")
async def get_risk_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from app.models.user_patient import PatientProfile
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        return []
        
    result = await db.execute(
        select(RiskEvent)
        .where(RiskEvent.patient_id == profile.id)
        .order_by(RiskEvent.created_at.desc())
    )
    history = result.scalars().all()
    return history
