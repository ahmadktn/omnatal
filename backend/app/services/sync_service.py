from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy import select, desc
from app.models.events import Checkin, Scan, RiskEvent, ClinicalReading
from app.schemas.sync import SyncPushRequest, SyncResponse, SyncPullResponse, ClinicalReadingSyncItem
from app.schemas.risk import RiskEvaluateRequest, SymptomsInput, VitalsInput
from app.services.risk_service import risk_service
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

        # For triggering risk evaluation if anything changed
        needs_evaluation = False
        latest_symptoms = {}
        latest_vitals = {}
        latest_ppg = "Normal"
        latest_pallor = "Normal"
        gest_week = 1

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
                    needs_evaluation = True
                    latest_symptoms = item.symptoms
                    gest_week = item.gestational_week_at_checkin or gest_week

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
                    needs_evaluation = True
                    if item.type == "fingertip_ppg":
                        latest_vitals = {"systolic": item.result.get("systolic"), "diastolic": item.result.get("diastolic")}
                        latest_ppg = item.result.get("summary", "Elevated Signal") # Fallback if summary missing
                    else:
                        latest_pallor = item.result.get("summary", "Severe Anaemia")
                    gest_week = item.gestational_week_at_scan or gest_week

            # Sync Risk Events (Patient only)
            # for item in data.risk_events:
                # ... rest of the code for risk events ...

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

        # Step 2: If new data arrived, re-evaluate risk for the patient
        if patient_id and needs_evaluation:
            try:
                # Fetch latest check-in to get latest symptoms
                result_checkin = await db.execute(
                    select(Checkin)
                    .where(Checkin.patient_id == patient_id)
                    .order_by(Checkin.client_created_at.desc(), Checkin.created_at.desc())
                    .limit(1)
                )
                last_checkin = result_checkin.scalar_one_or_none()
                db_symptoms = last_checkin.symptoms if last_checkin else {}
                
                # Fetch latest fingertip_ppg scan to get latest vitals
                result_ppg = await db.execute(
                    select(Scan)
                    .where(Scan.patient_id == patient_id, Scan.type == "fingertip_ppg")
                    .order_by(Scan.client_created_at.desc(), Scan.created_at.desc())
                    .limit(1)
                )
                last_ppg_scan = result_ppg.scalar_one_or_none()
                db_vitals = {}
                db_ppg_status = "Normal Signal"
                if last_ppg_scan:
                    res_ppg = last_ppg_scan.result
                    db_vitals = {"systolic": res_ppg.get("systolic"), "diastolic": res_ppg.get("diastolic")}
                    db_ppg_status = res_ppg.get("summary", "Normal Signal")

                # Fetch latest pallor scan to get latest pallor status
                result_pallor = await db.execute(
                    select(Scan)
                    .where(Scan.patient_id == patient_id, Scan.type == "pallor")
                    .order_by(Scan.client_created_at.desc(), Scan.created_at.desc())
                    .limit(1)
                )
                last_pallor_scan = result_pallor.scalar_one_or_none()
                db_pallor_status = "Normal"
                if last_pallor_scan:
                    db_pallor_status = last_pallor_scan.result.get("level", "normal")
                    if db_pallor_status.lower() == "normal":
                        db_pallor_status = "Normal"
                    elif "mild" in db_pallor_status.lower():
                        db_pallor_status = "Mild Anaemia"
                    elif "severe" in db_pallor_status.lower():
                        db_pallor_status = "Severe Anaemia"

                # Fetch obstetric history for deeper context
                from app.models.user_patient import PatientProfile
                result = await db.execute(select(PatientProfile).where(PatientProfile.id == patient_id))
                profile = result.scalar_one_or_none()
                
                eval_req = RiskEvaluateRequest(
                    symptoms=SymptomsInput(**db_symptoms) if db_symptoms else SymptomsInput(),
                    vitals=VitalsInput(**db_vitals) if db_vitals else None,
                    ppg_status=db_ppg_status,
                    pallor_status=db_pallor_status,
                    prior_preeclampsia=profile.prior_preeclampsia if profile else False,
                    prior_pph=profile.prior_pph if profile else False,
                    gestational_week=gest_week
                )
                
                risk_result = await risk_service.evaluate_risk(eval_req, db, patient_id)
                
                # Save the new risk event
                new_risk = RiskEvent(
                    patient_id=patient_id,
                    level=risk_result.level,
                    explanation=risk_result.explanation,
                    action_card=risk_result.action_card,
                    trigger_sources=risk_result.trigger_sources,
                    monitors=risk_result.monitors
                )
                db.add(new_risk)
                await db.commit()
                logger.info(f"Auto-triggered risk evaluation for patient {patient_id}: {risk_result.level}")
            except Exception as e:
                logger.error(f"Failed auto-risk evaluation: {str(e)}")

        return SyncResponse(
            success=True,
            synced_counts=synced_counts,
            last_synced_at=datetime.utcnow()
        )

    async def pull_data(self, patient_id: UUID, last_synced_at: Optional[datetime], db: AsyncSession) -> SyncPullResponse:
        from app.schemas.sync import ScanSyncItem, CheckinSyncItem
        
        # 1. Pull Clinical Readings
        query_readings = select(ClinicalReading).where(ClinicalReading.patient_id == patient_id)
        if last_synced_at:
            query_readings = query_readings.where(ClinicalReading.created_at > last_synced_at)
        result_readings = await db.execute(query_readings.order_by(ClinicalReading.created_at.desc()))
        readings = result_readings.scalars().all()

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

        # 2. Pull Scans
        query_scans = select(Scan).where(Scan.patient_id == patient_id)
        if last_synced_at:
            query_scans = query_scans.where(Scan.created_at > last_synced_at)
        result_scans = await db.execute(query_scans.order_by(Scan.created_at.desc()))
        scans = result_scans.scalars().all()
        scan_items = [
            ScanSyncItem(
                local_id=s.local_id,
                client_created_at=s.client_created_at or s.created_at,
                type=s.type,
                result=s.result,
                gestational_week_at_scan=s.gestational_week_at_scan
            ) for s in scans
        ]

        # 3. Pull Checkins
        query_checkins = select(Checkin).where(Checkin.patient_id == patient_id)
        if last_synced_at:
            query_checkins = query_checkins.where(Checkin.created_at > last_synced_at)
        result_checkins = await db.execute(query_checkins.order_by(Checkin.created_at.desc()))
        checkins = result_checkins.scalars().all()
        checkin_items = [
            CheckinSyncItem(
                local_id=c.local_id,
                client_created_at=c.client_created_at or c.created_at,
                source=c.source,
                symptoms=c.symptoms,
                raw_transcript=c.raw_transcript,
                gestational_week_at_checkin=c.gestational_week_at_checkin
            ) for c in checkins
        ]

        # 4. Latest Risk Level
        risk_result = await db.execute(
            select(RiskEvent.level)
            .where(RiskEvent.patient_id == patient_id)
            .order_by(desc(RiskEvent.created_at))
            .limit(1)
        )
        latest_risk = risk_result.scalar_one_or_none() or "green"

        return SyncPullResponse(
            clinical_readings=clinical_items,
            scans=scan_items,
            checkins=checkin_items,
            latest_risk_level=latest_risk,
            server_time=datetime.utcnow()
        )

sync_service = SyncService()
