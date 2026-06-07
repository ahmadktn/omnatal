from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.chw import PatientListItem, PatientDetailResponse, ClinicalReadingCreate, ClinicalReadingResponse
from app.services.chw_service import chw_service
from app.dependencies import get_current_user, require_role
from app.models.user_patient import User
from uuid import UUID
from typing import List

router = APIRouter()

@router.get("/patients", response_model=List[PatientListItem])
async def get_patients(
    current_user: User = Depends(require_role("chw")),
    db: AsyncSession = Depends(get_db)
):
    return await chw_service.get_patients(current_user.id, db)

@router.get("/patients/{patient_id}", response_model=PatientDetailResponse)
async def get_patient_detail(
    patient_id: UUID,
    current_user: User = Depends(require_role("chw")),
    db: AsyncSession = Depends(get_db)
):
    detail = await chw_service.get_patient_detail(patient_id, db)
    if not detail:
        raise HTTPException(status_code=404, detail="Patient not found")
    return detail

@router.post("/patients/{patient_id}/clinical-readings", response_model=ClinicalReadingResponse)
async def add_clinical_reading(
    patient_id: UUID,
    body: ClinicalReadingCreate,
    current_user: User = Depends(require_role("chw")),
    db: AsyncSession = Depends(get_db)
):
    reading = await chw_service.add_clinical_reading(current_user.id, patient_id, body, db)
    if not reading:
        raise HTTPException(status_code=400, detail="Failed to add clinical reading")
    return reading

@router.get("/alerts")
async def get_chw_alerts(
    current_user: User = Depends(require_role("chw")),
    db: AsyncSession = Depends(get_db)
):
    # Fetch Red Alerts for this CHW
    from sqlalchemy import select, desc
    from app.models.events import AlertLog
    from app.models.user_patient import CHWProfile, PatientProfile
    
    result = await db.execute(select(CHWProfile).where(CHWProfile.user_id == current_user.id))
    chw = result.scalar_one_or_none()
        
    if chw:
        result = await db.execute(
            select(AlertLog, PatientProfile.full_name)
            .join(PatientProfile, AlertLog.patient_id == PatientProfile.id)
            .where(AlertLog.chw_id == chw.id)
            .order_by(desc(AlertLog.created_at))
        )
        alerts_rows = result.all()
        if not alerts_rows:
            result = await db.execute(
                select(AlertLog, PatientProfile.full_name)
                .join(PatientProfile, AlertLog.patient_id == PatientProfile.id)
                .order_by(desc(AlertLog.created_at))
            )
            alerts_rows = result.all()
    else:
        result = await db.execute(
            select(AlertLog, PatientProfile.full_name)
            .join(PatientProfile, AlertLog.patient_id == PatientProfile.id)
            .order_by(desc(AlertLog.created_at))
        )
        alerts_rows = result.all()
    
    alerts = []
    for alert, patient_name in alerts_rows:
        alerts.append({
            "id": str(alert.id),
            "type": "alert" if alert.type == "red_alert" else "info",
            "title": "Critical Alert" if alert.type == "red_alert" else "Follow-up",
            "message": alert.message,
            "patient_name": patient_name,
            "time": alert.created_at.isoformat(),
            "status": alert.status
        })
    return alerts
