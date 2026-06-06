from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy import select
from app.models.events import Checkin, Scan, RiskEvent, ClinicalReading
from app.schemas.sync import SyncPushRequest, SyncResponse, SyncPullResponse, ClinicalReadingSyncItem
from uuid import UUID
from datetime import datetime
from typing import Optional
from loguru import logger

class SyncService:
    async def sync_data(self, patient_id: Optional[UUID], chw_id: Optional[UUID], data: SyncPushRequest, db: AsyncSession) -> SyncResponse:
        synced_counts = {
            "checkins": 0,
            "scans": 0,
            "risk_events": 0,
            "clinical_readings": 0
        }

        # Sync Checkins (Patient only)
        if patient_id:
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

            # Sync Scans (Patient only)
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

            # Sync Risk Events (Patient only)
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

        # Sync Clinical Readings (CHW only)
        if chw_id:
            for item in data.clinical_readings:
                stmt = insert(ClinicalReading).values(
                    local_id=item.local_id,
                    patient_id=item.patient_id,
                    chw_id=chw_id,
                    bp_systolic=item.bp_systolic,
                    bp_diastolic=item.bp_diastolic,
                    weight_kg=item.weight_kg,
                    fundal_height_cm=item.fundal_height_cm,
                    fetal_heart_rate=item.fetal_heart_rate,
                    proteinuria=item.proteinuria,
                    notes=item.notes,
                    client_created_at=item.client_created_at
                ).on_conflict_do_nothing(index_elements=["local_id"])
                result = await db.execute(stmt)
                if result.rowcount > 0:
                    synced_counts["clinical_readings"] += 1

        await db.commit()
        
        return SyncResponse(
            success=True,
            synced_counts=synced_counts,
            last_synced_at=datetime.utcnow()
        )

    async def pull_data(self, patient_id: UUID, last_synced_at: Optional[datetime], db: AsyncSession) -> SyncPullResponse:
        query = select(ClinicalReading).where(ClinicalReading.patient_id == patient_id)
        
        if last_synced_at:
            query = query.where(ClinicalReading.created_at > last_synced_at)
        
        result = await db.execute(query.order_by(ClinicalReading.created_at.desc()))
        readings = result.scalars().all()

        clinical_items = [
            ClinicalReadingSyncItem(
                id=r.id,
                patient_id=r.patient_id,
                chw_id=r.chw_id,
                bp_systolic=r.bp_systolic,
                bp_diastolic=r.bp_diastolic,
                weight_kg=float(r.weight_kg) if r.weight_kg else None,
                fundal_height_cm=float(r.fundal_height_cm) if r.fundal_height_cm else None,
                fetal_heart_rate=r.fetal_heart_rate,
                proteinuria=r.proteinuria,
                notes=r.notes,
                created_at=r.created_at
            ) for r in readings
        ]

        return SyncPullResponse(
            clinical_readings=clinical_items,
            server_time=datetime.utcnow()
        )

sync_service = SyncService()
