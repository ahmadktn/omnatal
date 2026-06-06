from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.auth import RegisterRequest, LoginRequest, TokenResponse, RefreshRequest, UserResponse, LogoutRequest
from app.services.auth_service import auth_service
from app.dependencies import get_current_user
from app.models.user_patient import User
from app.middleware.rate_limit import limiter
from fastapi import Request

router = APIRouter()

@router.post("/register", status_code=status.HTTP_201_CREATED, response_model=UserResponse)
@limiter.limit("1000/minute")
async def register(request: Request, body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.register(body, db)

@router.post("/login", response_model=TokenResponse)
@limiter.limit("1000/minute")
async def login(request: Request, body: LoginRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.login(body, db)

@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: RefreshRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.refresh_tokens(body, db)

@router.post("/logout")
async def logout(body: LogoutRequest, db: AsyncSession = Depends(get_db)):
    return await auth_service.logout(body, db)

@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    from sqlalchemy import select
    from app.models.user_patient import PatientProfile, CHWProfile
    
    # Base response
    resp_data = {
        "id": current_user.id,
        "phone": current_user.phone,
        "role": current_user.role,
        "is_verified": current_user.is_verified
    }
    
    if current_user.role == "patient":
        result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == current_user.id))
        profile = result.scalar_one_or_none()
        if profile:
            resp_data.update({
                "full_name": profile.full_name,
                "age": profile.age,
                "gestational_week": profile.gestational_week,
                "gravida": profile.gravida,
                "parity": profile.parity
            })
    elif current_user.role == "chw":
        result = await db.execute(select(CHWProfile).where(CHWProfile.user_id == current_user.id))
        profile = result.scalar_one_or_none()
        if profile:
            resp_data.update({
                "full_name": profile.full_name,
                "employee_id": profile.employee_id,
                "facility_name": profile.facility_name,
                "coverage_area": profile.coverage_area
            })
            
    return resp_data
