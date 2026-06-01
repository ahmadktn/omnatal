from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user_patient import PatientProfile
from app.schemas.patient import PatientProfileUpdate
from uuid import UUID

class PatientService:
    async def get_profile(self, user_id: UUID, db: AsyncSession) -> PatientProfile:
        result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user_id))
        return result.scalar_one_or_none()

    async def update_profile(self, user_id: UUID, data: PatientProfileUpdate, db: AsyncSession) -> PatientProfile:
        profile = await self.get_profile(user_id, db)
        if not profile:
            return None
        
        for key, value in data.model_dump(exclude_unset=True).items():
            setattr(profile, key, value)
        
        await db.commit()
        await db.refresh(profile)
        return profile

patient_service = PatientService()
