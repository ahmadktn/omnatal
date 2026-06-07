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

        # --- SEED EVENTS FOR PATIENT 1 (AMINA - GREEN) ---
        db.add(Checkin(
            local_id=uuid.uuid4(), patient_id=p1.id, source="chat",
            symptoms={"headache": False, "swelling": False, "bleeding": False},
            raw_transcript="Feeling very well today.",
            gestational_week_at_checkin=24,
            client_created_at=datetime.datetime.now() - datetime.timedelta(days=1),
            created_at=datetime.datetime.now() - datetime.timedelta(days=1),
            synced_at=datetime.datetime.now()
        ))
        db.add(Scan(
            local_id=uuid.uuid4(), patient_id=p1.id, type="fingertip_ppg",
            result={"systolic": 118, "diastolic": 76, "riskFlag": "green", "summary": "Normal Signal"},
            gestational_week_at_scan=24,
            client_created_at=datetime.datetime.now() - datetime.timedelta(hours=10),
            created_at=datetime.datetime.now() - datetime.timedelta(hours=10),
            synced_at=datetime.datetime.now()
        ))
        db.add(RiskEvent(
            patient_id=p1.id, level="green",
            explanation="Pregnancy is progressing normally. All vitals stable.",
            action_card={"title": "Continue check-ins", "instruction": "Next routine ANC in 2 weeks."},
            created_at=datetime.datetime.now() - datetime.timedelta(hours=9)
        ))

        # --- SEED EVENTS FOR PATIENT 2 (ZAINAB - RED) ---
        db.add(Checkin(
            local_id=uuid.uuid4(), patient_id=p2.id, source="voice",
            symptoms={"headache": True, "vision_blur": True, "swelling": True},
            raw_transcript="I have a very bad headache since morning and my face looks swollen.",
            gestational_week_at_checkin=32,
            client_created_at=datetime.datetime.now() - datetime.timedelta(hours=4),
            created_at=datetime.datetime.now() - datetime.timedelta(hours=4),
            synced_at=datetime.datetime.now()
        ))
        db.add(Scan(
            local_id=uuid.uuid4(), patient_id=p2.id, type="fingertip_ppg",
            result={"systolic": 155, "diastolic": 98, "riskFlag": "red", "summary": "Elevated Signal"},
            gestational_week_at_scan=32,
            client_created_at=datetime.datetime.now() - datetime.timedelta(hours=3),
            created_at=datetime.datetime.now() - datetime.timedelta(hours=3),
            synced_at=datetime.datetime.now()
        ))
        db.add(RiskEvent(
            patient_id=p2.id, level="red",
            explanation="CRITICAL: Severe headache and vision blur with high BP (155/98) at 32 weeks indicates high risk of Preeclampsia.",
            action_card={"title": "Go to hospital now!", "instruction": "Seek immediate medical attention at the nearest emergency facility."},
            trigger_sources=["checkin", "scan"],
            created_at=datetime.datetime.now() - datetime.timedelta(hours=2)
        ))

        # --- SEED EVENTS FOR PATIENT 3 (HAUWA - YELLOW) ---
        db.add(Scan(
            local_id=uuid.uuid4(), patient_id=p3.id, type="pallor",
            result={"level": "mild", "confidence": 0.82, "riskFlag": "yellow", "summary": "Mild Anaemia"},
            gestational_week_at_scan=16,
            client_created_at=datetime.datetime.now() - datetime.timedelta(days=2),
            created_at=datetime.datetime.now() - datetime.timedelta(days=2),
            synced_at=datetime.datetime.now()
        ))
        db.add(RiskEvent(
            patient_id=p3.id, level="yellow",
            explanation="Signs of mild anemia detected. Patient reports fatigue.",
            action_card={"title": "Increase iron intake", "instruction": "Eat more leafy greens and take iron supplements as prescribed."},
            trigger_sources=["scan"],
            created_at=datetime.datetime.now() - datetime.timedelta(days=2)
        ))
        db.add(ClinicalReading(
            local_id=uuid.uuid4(), patient_id=p3.id, chw_id=chw1.id,
            bp_systolic=110, bp_diastolic=70, weight_kg=58.0,
            fundal_height_cm=16.0, fetal_heart_rate=150, proteinuria="trace",
            notes="Mild anemia noted. Prescribed iron tablets.",
            client_created_at=datetime.datetime.now() - datetime.timedelta(days=2),
            created_at=datetime.datetime.now() - datetime.timedelta(days=2),
            synced_at=datetime.datetime.now()
        ))

        await db.commit()
        print("Data seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
