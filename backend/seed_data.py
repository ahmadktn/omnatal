import asyncio
import uuid
import datetime
import hashlib
import sys
import os
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# Add the current directory to sys.path to allow importing from 'app'
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.database import async_session_factory, engine
from app.services.auth_service import auth_service
from app.schemas.auth import RegisterRequest
from app.models.user_patient import User, PatientProfile, CHWProfile
from app.models.events import Checkin, Scan, RiskEvent, ClinicalReading

async def get_or_create_chw(db: AsyncSession, data: RegisterRequest):
    phone_hash = hashlib.sha256(data.phone.encode("utf-8")).hexdigest()
    result = await db.execute(select(User).where(User.phone_hash == phone_hash))
    user = result.scalar_one_or_none()
    
    if not user:
        user = await auth_service.register(data, db)
        print(f"Created CHW: {data.full_name}")
    else:
        print(f"CHW already exists: {data.full_name}")
    
    result = await db.execute(select(CHWProfile).where(CHWProfile.user_id == user.id))
    return result.scalar_one()

async def get_or_create_patient(db: AsyncSession, data: RegisterRequest, chw_id: uuid.UUID = None):
    phone_hash = hashlib.sha256(data.phone.encode("utf-8")).hexdigest()
    result = await db.execute(select(User).where(User.phone_hash == phone_hash))
    user = result.scalar_one_or_none()
    
    if not user:
        user = await auth_service.register(data, db)
        print(f"Created Patient: {data.full_name}")
    else:
        print(f"Patient already exists: {data.full_name}")
    
    result = await db.execute(select(PatientProfile).where(PatientProfile.user_id == user.id))
    profile = result.scalar_one()
    
    if chw_id and profile.chw_id != chw_id:
        profile.chw_id = chw_id
        await db.commit()
        await db.refresh(profile)
    
    return profile

async def seed_data():
    print("Starting data seeding...")
    async with async_session_factory() as db:
        # 1. Create CHW
        chw1 = await get_or_create_chw(db, RegisterRequest(
            phone="+2348001112222",
            password="password123",
            role="chw",
            full_name="Nurse Fatima Ibrahim",
            employee_id="CHW-2026-001",
            facility_name="Katsina General Hospital"
        ))

        # 2. Create Patient 1: Stable/Green
        p1 = await get_or_create_patient(db, RegisterRequest(
            phone="+2348003334444",
            password="password123",
            role="patient",
            full_name="Amina Yusuf",
            age=28,
            gestational_week=24,
            gravida=2,
            parity=1
        ), chw1.id)

        # 3. Create Patient 2: High Risk/Red (Preeclampsia signs)
        p2 = await get_or_create_patient(db, RegisterRequest(
            phone="+2348005556666",
            password="password123",
            role="patient",
            full_name="Zainab Bello",
            age=34,
            gestational_week=32,
            gravida=4,
            parity=3
        ), chw1.id)

        # 4. Create Patient 3: Watch/Yellow (Mild Anemia)
        p3 = await get_or_create_patient(db, RegisterRequest(
            phone="+2348007778888",
            password="password123",
            role="patient",
            full_name="Hauwa Musa",
            age=22,
            gestational_week=16,
            gravida=1,
            parity=0
        ), chw1.id)

        now = datetime.datetime.now()

        now = datetime.datetime.now()

        # --- SEED EVENTS FOR PATIENT 1 (AMINA - GREEN) ---
        # Generate weekly data from week 12 to 24
        for w in range(12, 25):
            weeks_ago = 24 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            db.add(Checkin(
                local_id=uuid.uuid4(), patient_id=p1.id, source="chat",
                symptoms={"headache": False, "swelling": False, "bleeding": False},
                raw_transcript=f"Feeling well at week {w}. No major issues.",
                gestational_week_at_checkin=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p1.id, type="fingertip_ppg",
                result={"systolic": 115 + (w % 4), "diastolic": 72 + (w % 3), "riskFlag": "green", "summary": "Normal Signal"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))
            if w % 4 == 0:
                db.add(ClinicalReading(
                    local_id=uuid.uuid4(), patient_id=p1.id, chw_id=chw1.id,
                    bp_systolic=115 + (w % 4), bp_diastolic=72 + (w % 3), weight_kg=60.0 + (w * 0.5),
                    fundal_height_cm=float(w), fetal_heart_rate=140, proteinuria="none",
                    notes="Routine checkup, all normal.",
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))

        db.add(RiskEvent(
            patient_id=p1.id, level="green",
            explanation="Pregnancy is progressing normally. All vitals stable.",
            action_card={"title": "Continue check-ins", "instruction": "Next routine ANC in 2 weeks."},
            created_at=now - datetime.timedelta(hours=1)
        ))

        # --- SEED EVENTS FOR PATIENT 2 (ZAINAB - RED) ---
        # Generate weekly data from week 20 to 32
        for w in range(20, 33):
            weeks_ago = 32 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            # Risk increases over time
            if w < 28:
                risk_flag = "green"
                sys_bp = 125 + (w % 5)
                dia_bp = 80 + (w % 3)
                symp = {"headache": False, "vision_blur": False, "swelling": False}
                transcript = f"Week {w}, feeling okay. Minor back pain."
            elif w < 32:
                risk_flag = "yellow"
                sys_bp = 138 + (w % 5)
                dia_bp = 88 + (w % 3)
                symp = {"headache": True, "vision_blur": False, "swelling": True}
                transcript = f"Week {w}, having some headaches and slight swelling."
            else:
                risk_flag = "red"
                sys_bp = 155
                dia_bp = 98
                symp = {"headache": True, "vision_blur": True, "swelling": True}
                transcript = "I have a very bad headache since morning and my face looks swollen."

            db.add(Checkin(
                local_id=uuid.uuid4(), patient_id=p2.id, source="voice",
                symptoms=symp,
                raw_transcript=transcript,
                gestational_week_at_checkin=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p2.id, type="fingertip_ppg",
                result={"systolic": sys_bp, "diastolic": dia_bp, "riskFlag": risk_flag, "summary": f"{'Elevated' if risk_flag != 'green' else 'Normal'} Signal"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))
            
            if risk_flag != "green" and w == 30:
                db.add(RiskEvent(
                    patient_id=p2.id, level="yellow",
                    explanation="Elevated BP with headache and swelling. Monitoring required.",
                    action_card={"title": "Monitor BP closely", "instruction": "Check BP again in 2 days. Rest and hydrate."},
                    trigger_sources=["checkin", "scan"],
                    created_at=event_date + datetime.timedelta(hours=1)
                ))

        db.add(RiskEvent(
            patient_id=p2.id, level="red",
            explanation="CRITICAL: Severe headache and vision blur with high BP (155/98) at 32 weeks indicates high risk of Preeclampsia.",
            action_card={"title": "Go to hospital now!", "instruction": "Seek immediate medical attention at the nearest emergency facility."},
            trigger_sources=["checkin", "scan"],
            created_at=now - datetime.timedelta(hours=2)
        ))

        # --- SEED EVENTS FOR PATIENT 3 (HAUWA - YELLOW) ---
        # Generate weekly data from week 6 to 16
        for w in range(6, 17):
            weeks_ago = 16 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            if w < 14:
                risk_flag = "green"
                level = "normal"
                conf = 0.88
            else:
                risk_flag = "yellow"
                level = "mild"
                conf = 0.82

            if w % 2 == 0:
                db.add(Scan(
                    local_id=uuid.uuid4(), patient_id=p3.id, type="pallor",
                    result={"level": level, "confidence": conf, "riskFlag": risk_flag, "summary": f"{level.title()} Anaemia" if level != "normal" else "Normal Colour"},
                    gestational_week_at_scan=w,
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))
            
            if w % 4 == 0:
                db.add(ClinicalReading(
                    local_id=uuid.uuid4(), patient_id=p3.id, chw_id=chw1.id,
                    bp_systolic=110, bp_diastolic=70, weight_kg=54.0 + (w * 0.3),
                    fundal_height_cm=float(w), fetal_heart_rate=145, proteinuria="none" if risk_flag == "green" else "trace",
                    notes="Routine visit." if risk_flag == "green" else "Mild anemia noted. Prescribed iron tablets.",
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))

        db.add(RiskEvent(
            patient_id=p3.id, level="yellow",
            explanation="Signs of mild anemia detected. Patient reports fatigue.",
            action_card={"title": "Increase iron intake", "instruction": "Eat more leafy greens and take iron supplements as prescribed."},
            trigger_sources=["scan"],
            created_at=now - datetime.timedelta(hours=1)
        ))

        await db.commit()
        print("Data seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
