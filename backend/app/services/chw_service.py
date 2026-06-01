from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.models.user_patient import PatientProfile, CHWProfile
from app.models.events import ClinicalReading, RiskEvent, Checkin, Scan
from app.schemas.chw import PatientListItem, PatientDetailResponse, ClinicalReadingCreate
from uuid import UUID
from typing import List
from datetime import datetime

class CHWService:
    async def get_patients(self, chw_user_id: UUID, db: AsyncSession) -> List[PatientListItem]:
        # Get CHW Profile first
        result = await db.execute(select(CHWProfile).where(CHWProfile.user_id == chw_user_id))
        chw = result.scalar_one_or_none()
        if not chw:
            return []

        result = await db.execute(select(PatientProfile).where(PatientProfile.chw_id == chw.id))
        patients = result.scalars().all()

        patient_list = []
        for p in patients:
            # Get latest risk level
            risk_result = await db.execute(
                select(RiskEvent.level)
                .where(RiskEvent.patient_id == p.id)
                .order_by(desc(RiskEvent.created_at))
                .limit(1)
            )
            level = risk_result.scalar_one_or_none() or "green"
            
            patient_list.append(PatientListItem(
                id=p.id,
                full_name=p.full_name,
                gestational_week=p.gestational_week,
                latest_risk_level=level
            ))
        
        return patient_list

    async def get_patient_detail(self, patient_id: UUID, db: AsyncSession) -> PatientDetailResponse:
        result = await db.execute(select(PatientProfile).where(PatientProfile.id == patient_id))
        p = result.scalar_one_or_none()
        if not p:
            return None

        # Get latest risk level
        risk_result = await db.execute(
            select(RiskEvent.level)
            .where(RiskEvent.patient_id == p.id)
            .order_by(desc(RiskEvent.created_at))
            .limit(1)
        )
        level = risk_result.scalar_one_or_none() or "green"

        # Construct timeline (simplified for now)
        timeline = []
        
        # Add Clinical Readings to timeline
        readings_result = await db.execute(select(ClinicalReading).where(ClinicalReading.patient_id == p.id).order_by(desc(ClinicalReading.created_at)))
        for r in readings_result.scalars().all():
            timeline.append({
                "type": "clinical_reading",
                "timestamp": r.created_at,
                "data": {
                    "bp": f"{r.bp_systolic}/{r.bp_diastolic}" if r.bp_systolic else "N/A",
                    "notes": r.notes
                }
            })
            
        # Add Risk Events to timeline
        risk_events_result = await db.execute(select(RiskEvent).where(RiskEvent.patient_id == p.id).order_by(desc(RiskEvent.created_at)))
        for r in risk_events_result.scalars().all():
            timeline.append({
                "type": "risk_event",
                "timestamp": r.created_at,
                "data": {
                    "level": r.level,
                    "explanation": r.explanation
                }
            })

        timeline.sort(key=lambda x: x["timestamp"], reverse=True)

        return PatientDetailResponse(
            id=p.id,
            full_name=p.full_name,
            age=p.age,
            gestational_week=p.gestational_week,
            gravida=p.gravida,
            parity=p.parity,
            prior_pph=p.prior_pph,
            prior_preeclampsia=p.prior_preeclampsia,
            prior_gesta_htn=p.prior_gesta_htn,
            kin_name=p.kin_name,
            kin_phone=p.kin_phone,
            latest_risk_level=level,
            timeline=timeline
        )

    async def add_clinical_reading(self, chw_user_id: UUID, patient_id: UUID, data: ClinicalReadingCreate, db: AsyncSession):
        # Get CHW Profile
        result = await db.execute(select(CHWProfile).where(CHWProfile.user_id == chw_user_id))
        chw = result.scalar_one_or_none()
        if not chw:
            return None

        reading = ClinicalReading(
            local_id=data.local_id,
            patient_id=patient_id,
            chw_id=chw.id,
            bp_systolic=data.bp_systolic,
            bp_diastolic=data.bp_diastolic,
            weight_kg=data.weight_kg,
            fundal_height_cm=data.fundal_height_cm,
            fetal_heart_rate=data.fetal_heart_rate,
            proteinuria=data.proteinuria,
            notes=data.notes,
            client_created_at=data.client_created_at
        )
        db.add(reading)
        await db.commit()
        await db.refresh(reading)
        return reading

chw_service = CHWService()
