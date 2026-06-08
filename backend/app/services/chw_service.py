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

        if chw:
            result = await db.execute(
                select(PatientProfile)
                .where(PatientProfile.chw_id == chw.id)
            )
            patients = result.scalars().all()
            if not patients:
                result = await db.execute(select(PatientProfile))
                patients = result.scalars().all()
        else:
            result = await db.execute(select(PatientProfile))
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
            
            # Get latest activity timestamp
            # Combine checkins, scans, readings
            c_latest = await db.execute(select(Checkin.created_at).where(Checkin.patient_id == p.id).order_by(desc(Checkin.created_at)).limit(1))
            s_latest = await db.execute(select(Scan.created_at).where(Scan.patient_id == p.id).order_by(desc(Scan.created_at)).limit(1))
            r_latest = await db.execute(select(ClinicalReading.created_at).where(ClinicalReading.patient_id == p.id).order_by(desc(ClinicalReading.created_at)).limit(1))
            
            timestamps = [t.scalar_one_or_none() for t in [c_latest, s_latest, r_latest]]
            valid_timestamps = [t for t in timestamps if t]
            last_check_in = max(valid_timestamps) if valid_timestamps else None

            patient_list.append(PatientListItem(
                id=p.id,
                full_name=p.full_name,
                gestational_week=p.gestational_week,
                latest_risk_level=level,
                last_check_in=last_check_in,
              #  profile_photo=None
            ))
        
        return patient_list

    async def get_patient_detail(self, patient_id: UUID, db: AsyncSession) -> PatientDetailResponse:
        from app.models.user_patient import User
        result = await db.execute(
            select(PatientProfile, User.phone)
            .join(User, PatientProfile.user_id == User.id)
            .where(PatientProfile.id == patient_id)
        )
        row = result.first()
        if not row:
            return None
        
        p, phone = row

        # Get latest risk level and monitors
        risk_result = await db.execute(
            select(RiskEvent.level, RiskEvent.monitors)
            .where(RiskEvent.patient_id == p.id)
            .order_by(desc(RiskEvent.created_at))
            .limit(1)
        )
        risk_row = risk_result.first()
        level = "green"
        monitors = None
        if risk_row:
            level, monitors = risk_row

        # Construct standardized timeline
        timeline = []
        
        # 1. Add Check-ins
        checkins = await db.execute(select(Checkin).where(Checkin.patient_id == p.id).order_by(desc(Checkin.created_at)))
        for c in checkins.scalars().all():
            timeline.append({
                "id": str(c.id),
                "type": "checkin",
                "icon": "mic" if c.source == "voice" else "message",
                "title": f"{c.source.capitalize()} Check-in",
                "summary": f"Symptoms: {', '.join([k for k,v in c.symptoms.items() if v]) or 'None'}",
                "level": "green", # Needs actual risk linkage
                "timestamp": c.created_at
            })

        # 2. Add Scans
        scans = await db.execute(select(Scan).where(Scan.patient_id == p.id).order_by(desc(Scan.created_at)))
        for s in scans.scalars().all():
            summary = ""
            if s.type == "fingertip_ppg":
                summary = f"{s.result.get('systolic')}/{s.result.get('diastolic')} mmHg"
            else:
                summary = f"Level: {s.result.get('level')}"

            timeline.append({
                "id": str(s.id),
                "type": "bp_scan" if s.type == "fingertip_ppg" else "anemia_scan",
                "icon": "activity" if s.type == "fingertip_ppg" else "eye",
                "title": "Blood Pressure" if s.type == "fingertip_ppg" else "Anemia Scan",
                "summary": summary,
                "level": s.result.get("riskFlag", "green"),
                "timestamp": s.created_at
            })

        # 3. Add Clinical Readings
        readings = await db.execute(select(ClinicalReading).where(ClinicalReading.patient_id == p.id).order_by(desc(ClinicalReading.created_at)))
        for r in readings.scalars().all():
            timeline.append({
                "id": str(r.id),
                "type": "clinical",
                "icon": "clipboard",
                "title": "Clinical Reading",
                "summary": f"BP: {r.bp_systolic}/{r.bp_diastolic} · Weight: {r.weight_kg}kg",
                "level": "green",
                "timestamp": r.created_at
            })
            
        # 4. Add Risk Changes
        risk_events = await db.execute(select(RiskEvent).where(RiskEvent.patient_id == p.id).order_by(desc(RiskEvent.created_at)))
        for r in risk_events.scalars().all():
            timeline.append({
                "id": str(r.id),
                "type": "risk_change",
                "icon": "trending-up",
                "title": "Risk Level Updated",
                "summary": f"Level changed to {r.level.upper()}",
                "level": r.level,
                "timestamp": r.created_at
            })

        from datetime import datetime, timezone
        
        def safe_timestamp(item):
            t = item.get("timestamp")
            if not t:
                return datetime.min.replace(tzinfo=timezone.utc)
            if t.tzinfo is None:
                return t.replace(tzinfo=timezone.utc)
            return t

        timeline.sort(key=safe_timestamp, reverse=True)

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
            kin_relationship=p.kin_relationship,
            checkin_preference=p.checkin_preference,
            profile_photo=None,
            latest_risk_level=level,
            phone=phone,
            monitors=monitors,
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
