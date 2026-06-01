from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy import select
from app.models.events import Checkin, Scan, RiskEvent
from app.schemas.sync import SyncPushRequest, SyncResponse
from uuid import UUID
from datetime import datetime
from loguru import logger

class SyncService:
    async def sync_data(self, patient_id: UUID, data: SyncPushRequest, db: AsyncSession) -> SyncResponse:
        synced_counts = {
            "checkins": 0,
            "scans": 0,
            "risk_events": 0
        }

        # Sync Checkins
        for item in data.checkins:
            stmt = insert(Checkin).values(
                local_id=item.local_id,
                patient_id=patient_id,
                source=item.source,
                symptoms=item.symptoms,
                raw_transcript=item.raw_transcript,
                gestational_week_at_checkin=item.gestational_week_at_checkin,
                client_created_at=item.client_created_at
            ).on_conflict_do_nothing(index_elements=["local_id"])
            result = await db.execute(stmt)
            if result.rowcount > 0:
                synced_counts["checkins"] += 1

        # Sync Scans
        for item in data.scans:
            stmt = insert(Scan).values(
                local_id=item.local_id,
                patient_id=patient_id,
                type=item.type,
                result=item.result,
                gestational_week_at_scan=item.gestational_week_at_scan,
                client_created_at=item.client_created_at
            ).on_conflict_do_nothing(index_elements=["local_id"])
            result = await db.execute(stmt)
            if result.rowcount > 0:
                synced_counts["scans"] += 1

        # Sync Risk Events
        for item in data.risk_events:
            if item.local_id:
                stmt = insert(RiskEvent).values(
                    local_id=item.local_id,
                    patient_id=patient_id,
                    level=item.level,
                    explanation=item.explanation,
                    action_card=item.action_card,
                    trigger_sources=item.trigger_sources,
                    client_created_at=item.client_created_at
                ).on_conflict_do_nothing(index_elements=["local_id"])
            else:
                stmt = insert(RiskEvent).values(
                    patient_id=patient_id,
                    level=item.level,
                    explanation=item.explanation,
                    action_card=item.action_card,
                    trigger_sources=item.trigger_sources,
                    client_created_at=item.client_created_at
                )
            result = await db.execute(stmt)
            if result.rowcount > 0:
                synced_counts["risk_events"] += 1

        await db.commit()
        
        return SyncResponse(
            success=True,
            synced_counts=synced_counts,
            last_synced_at=datetime.utcnow()
        )

sync_service = SyncService()
