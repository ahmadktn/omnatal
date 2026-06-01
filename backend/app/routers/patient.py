from fastapi import APIRouter, Depends, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.patient import PatientProfileResponse, PatientProfileUpdate
from app.services.patient_service import patient_service
from app.dependencies import get_current_user, require_role
from app.models.user_patient import User

router = APIRouter()

@router.get("/profile", response_model=PatientProfileResponse)
async def get_profile(
    current_user: User = Depends(require_role("patient")),
    db: AsyncSession = Depends(get_db)
):
    profile = await patient_service.get_profile(current_user.id, db)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile

@router.put("/profile", response_model=PatientProfileResponse)
async def update_profile(
    body: PatientProfileUpdate,
    current_user: User = Depends(require_role("patient")),
    db: AsyncSession = Depends(get_db)
):
    profile = await patient_service.update_profile(current_user.id, body, db)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile
