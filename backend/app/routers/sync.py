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
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile, CHWProfile
    
    patient_id = None
    chw_id = None
    
    if current_user.role == "patient":
        result = await db.execute(select(PatientProfile.id).where(PatientProfile.user_id == current_user.id))
        patient_id = result.scalar_one_or_none()
    elif current_user.role == "chw":
        result = await db.execute(select(CHWProfile.id).where(CHWProfile.user_id == current_user.id))
        chw_id = result.scalar_one_or_none()
    
    if not patient_id and not chw_id:
        return SyncResponse(success=False, synced_counts={}, last_synced_at=datetime.utcnow())

    return await sync_service.sync_data(patient_id, chw_id, body, db)

@router.get("/pull", response_model=SyncPullResponse)
async def sync_pull(
    last_synced_at: Optional[datetime] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile
    
    # Pulling clinical readings currently only makes sense for Patients (their own)
    # or CHWs (all their assigned patients' updates if we want to sync them back)
    # PRD focus is Patient pulling their records.
    
    result = await db.execute(select(PatientProfile.id).where(PatientProfile.user_id == current_user.id))
    patient_id = result.scalar_one_or_none()
    
    if not patient_id:
        return SyncPullResponse(clinical_readings=[], server_time=datetime.utcnow())

    return await sync_service.pull_data(patient_id, last_synced_at, db)
