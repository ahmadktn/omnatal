from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.device import DeviceTokenCreate, DeviceTokenResponse
from app.services.device_service import device_service
from app.dependencies import get_current_user
from app.models.user_patient import User

router = APIRouter()

@router.post("/device-token", response_model=DeviceTokenResponse)
async def register_device(
    body: DeviceTokenCreate, 
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return await device_service.register_device_token(current_user.id, body, db)
