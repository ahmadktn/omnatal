from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.sync import SyncPushRequest, SyncResponse, SyncPullResponse
from app.services.sync_service import sync_service
from app.dependencies import get_current_user
from app.models.user_patient import User
from datetime import datetime
from typing import Optional

router = APIRouter()

@router.post("", response_model=SyncResponse)
async def sync_push(
    body: SyncPushRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # For now, we assume current_user is a patient or we have their patient_id
    # If CHW is syncing for a patient, we'd need a different approach or patient_id in body
    # But based on PRD, the mobile app pushes its own data.
    
    # We need to get the patient_id associated with the user
    # Let's assume User has a patient_profile relation or we can query it
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile
    
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        # If it's a CHW, they might be syncing clinical readings for multiple patients
        # But SyncPushRequest currently only handles checkins/scans/risk_events which are patient-centric
        return SyncResponse(success=False, synced_counts={}, last_synced_at=datetime.utcnow())

    return await sync_service.sync_data(profile.id, body, db)

@router.get("/pull", response_model=SyncPullResponse)
async def sync_pull(
    last_synced_at: Optional[datetime] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile
    
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
    profile = result.scalar_one_or_none()
    
    if not profile:
        return SyncPullResponse(clinical_readings=[], server_time=datetime.utcnow())

    return await sync_service.pull_data(profile.id, last_synced_at, db)
