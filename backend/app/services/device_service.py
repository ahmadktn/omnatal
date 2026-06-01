from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.events import DeviceToken
from app.schemas.device import DeviceTokenCreate
from uuid import UUID

class DeviceService:
    async def register_device_token(self, user_id: UUID, data: DeviceTokenCreate, db: AsyncSession) -> DeviceToken:
        # Check if token already exists for this user
        result = await db.execute(
            select(DeviceToken).where(DeviceToken.user_id == user_id, DeviceToken.token == data.token)
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            existing.platform = data.platform
            await db.commit()
            await db.refresh(existing)
            return existing

        device_token = DeviceToken(
            user_id=user_id,
            token=data.token,
            platform=data.platform
        )
        db.add(device_token)
        await db.commit()
        await db.refresh(device_token)
        return device_token

device_service = DeviceService()
