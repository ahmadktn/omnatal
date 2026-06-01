import pytest
from uuid import uuid4
from datetime import datetime, timezone
from app.services.sync_service import SyncService
from app.schemas.sync import SyncPushRequest, CheckinSyncItem
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.events import Checkin

@pytest.mark.asyncio
async def test_sync_checkins_idempotency(db_session: AsyncSession):
    sync_service = SyncService()
    patient_id = uuid4()
    local_id = uuid4()
    
    sync_data = SyncPushRequest(
        checkins=[
            CheckinSyncItem(
                local_id=local_id,
                client_created_at=datetime.now(timezone.utc),
                source="voice",
                symptoms={"bleeding": True}
            )
        ]
    )

    # First sync
    await sync_service.sync_data(patient_id, sync_data, db_session)
    
    # Second sync (same data)
    await sync_service.sync_data(patient_id, sync_data, db_session)
    
    # Verify only one record exists
    result = await db_session.execute(select(Checkin).where(Checkin.local_id == local_id))
    checkins = result.scalars().all()
    assert len(checkins) == 1
