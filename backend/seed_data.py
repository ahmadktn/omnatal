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
from app.models.events import Checkin, Scan, RiskEvent, ClinicalReading, AlertLog
from sqlalchemy import text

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
        # Delete existing seed data first to ensure fresh, realistic records
        seed_phones = ["+2348001112222", "+2348003334444", "+2348005556666", "+2348007778888"]
        for phone in seed_phones:
            phone_hash = hashlib.sha256(phone.encode("utf-8")).hexdigest()
            user_res = await db.execute(select(User).where(User.phone_hash == phone_hash))
            u = user_res.scalar_one_or_none()
            if u:
                await db.execute(text("DELETE FROM alert_logs WHERE patient_id = :uid OR chw_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM clinical_readings WHERE patient_id = :uid OR chw_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM risk_events WHERE patient_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM scans WHERE patient_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM checkins WHERE patient_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM patient_profiles WHERE user_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM chw_profiles WHERE user_id = :uid"), {"uid": u.id})
                await db.execute(text("DELETE FROM users WHERE id = :uid"), {"uid": u.id})
        await db.commit()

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

        # Helper to generate symptoms dictionary safely
        def make_symptoms(headache=False, swelling=False, bleeding=False, vision_blur=False, fatigue=False, fever=False):
            return {
                "headache": headache,
                "swelling": swelling,
                "bleeding": bleeding,
                "vision_blur": vision_blur,
                "fatigue": fatigue,
                "fever": fever,
                "abdominal_pain": False,
                "reduced_fetal_movement": False,
                "difficulty_breathing": False
            }

        # --- SEED EVENTS FOR PATIENT 1 (AMINA YUSUF - STABLE GREEN) ---
        # Weeks 12 to 24 (13 weeks of progressive history)
        for w in range(12, 25):
            weeks_ago = 24 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            # Amina remains perfectly stable throughout
            symptoms_dict = make_symptoms()
            systolic = 114 + (w % 3)
            diastolic = 72 + (w % 2)
            weight = 58.0 + (w - 12) * 0.4
            fundal = float(w)
            fhr = 140 + (w % 5)

            # 1. Check-in
            db.add(Checkin(
                local_id=uuid.uuid4(), patient_id=p1.id, source="chat",
                symptoms=symptoms_dict,
                raw_transcript=f"Routine check-in for gestational week {w}. I am feeling good and have no headaches or swelling.",
                gestational_week_at_checkin=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 2. PPG BP Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p1.id, type="fingertip_ppg",
                result={"systolic": systolic, "diastolic": diastolic, "riskFlag": "green", "summary": "Normal BP"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 3. Pallor Anemia Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p1.id, type="pallor",
                result={"level": "normal", "confidence": 0.92, "riskFlag": "green", "summary": "Normal Colour"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 4. Weekly Risk evaluation
            db.add(RiskEvent(
                patient_id=p1.id, level="green",
                explanation=f"All vitals stable at week {w}. PPG blood pressure {systolic}/{diastolic} mmHg is normal. No conjunctival pallor detected.",
                action_card={"title": "Continue check-ins", "instruction": "Next routine ANC checkup scheduled."},
                trigger_sources=["scan", "checkin"],
                created_at=event_date + datetime.timedelta(minutes=5)
            ))

            # 5. Bi-weekly Clinical Readings
            if w % 2 == 0:
                db.add(ClinicalReading(
                    local_id=uuid.uuid4(), patient_id=p1.id, chw_id=chw1.id,
                    bp_systolic=systolic, bp_diastolic=diastolic, weight_kg=weight,
                    fundal_height_cm=fundal, fetal_heart_rate=fhr, proteinuria="none",
                    notes=f"Clinical check at week {w} by Nurse Fatima. Patient is stable.",
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))

        # --- SEED EVENTS FOR PATIENT 2 (ZAINAB BELLO - STABLE TO CRITICAL RED) ---
        # Weeks 20 to 32 (13 weeks of progressive history showing preeclampsia onset)
        for w in range(20, 33):
            weeks_ago = 32 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            if w < 26:
                # Stage 1: Green/Stable
                level = "green"
                symptoms_dict = make_symptoms()
                systolic = 118 + (w % 3)
                diastolic = 76 + (w % 2)
                notes = f"Routine check at week {w}. Vitals normal."
                explanation = f"Vitals stable at week {w}. BP normal."
                action_card = {"title": "Continue check-ins", "instruction": "Check in again next week."}
            elif w < 30:
                # Stage 2: Yellow/Watch (Gestational hypertension Suspected)
                level = "yellow"
                symptoms_dict = make_symptoms(headache=True, swelling=True)
                systolic = 132 + (w % 4)
                diastolic = 84 + (w % 3)
                notes = f"Week {w} clinical: Mild edema and headache reported. Prescribed rest."
                explanation = f"Gestational hypertension warning at week {w}. BP elevated. Swelling reported."
                action_card = {"title": "BP Monitoring", "instruction": "Monitor blood pressure daily. Rest and elevate feet."}
            else:
                # Stage 3: Red/Critical (Preeclampsia suspected)
                level = "red"
                symptoms_dict = make_symptoms(headache=True, swelling=True, vision_blur=True)
                systolic = 152 + (w % 5)
                diastolic = 96 + (w % 3)
                notes = f"Week {w} clinical: Severe edema and vision blur. High BP. Proteinuria detected."
                explanation = f"CRITICAL: Signs of severe preeclampsia at week {w}. Extremely high BP ({systolic}/{diastolic}), persistent headache, and vision disturbances."
                action_card = {"title": "Urgent Care Required", "instruction": "Please proceed to the hospital immediately."}

            weight = 68.0 + (w - 20) * 0.6 + (1.5 if level == "red" else 0.0) # Fluid retention weight gain
            fundal = float(w)
            fhr = 144 + (w % 6)

            # 1. Check-in
            db.add(Checkin(
                local_id=uuid.uuid4(), patient_id=p2.id, source="voice",
                symptoms=symptoms_dict,
                raw_transcript=f"Voice update at week {w}: " + (
                    "I am doing alright, no problems." if level == "green" else
                    "I have some slight headache and my ankles are a bit swollen today." if level == "yellow" else
                    "I have a very severe headache since morning. My vision is blurry and my face looks swollen."
                ),
                gestational_week_at_checkin=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 2. PPG BP Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p2.id, type="fingertip_ppg",
                result={"systolic": systolic, "diastolic": diastolic, "riskFlag": level, "summary": f"{level.upper()} Risk BP"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 3. Pallor Anemia Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p2.id, type="pallor",
                result={"level": "normal", "confidence": 0.88, "riskFlag": "green", "summary": "Normal Colour"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 4. Weekly Risk evaluation
            db.add(RiskEvent(
                patient_id=p2.id, level=level,
                explanation=explanation,
                action_card=action_card,
                trigger_sources=["scan", "checkin"],
                created_at=event_date + datetime.timedelta(minutes=5)
            ))

            # 5. Clinical Readings
            if w % 2 == 0 or level == "red":
                db.add(ClinicalReading(
                    local_id=uuid.uuid4(), patient_id=p2.id, chw_id=chw1.id,
                    bp_systolic=systolic, bp_diastolic=diastolic, weight_kg=weight,
                    fundal_height_cm=fundal, fetal_heart_rate=fhr,
                    proteinuria="none" if level == "green" else "trace" if level == "yellow" else "plus2",
                    notes=notes,
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))

            # 6. Alert Log for critical alerts
            if level == "red":
                db.add(AlertLog(
                    patient_id=p2.id,
                    chw_id=chw1.id,
                    type="red_alert",
                    status="sent",
                    message=explanation,
                    created_at=event_date + datetime.timedelta(minutes=10)
                ))

        # --- SEED EVENTS FOR PATIENT 3 (HAUWA MUSA - ANEMIA WATCH) ---
        # Weeks 8 to 18 (11 weeks of progressive history)
        for w in range(8, 19):
            weeks_ago = 18 - w
            event_date = now - datetime.timedelta(weeks=weeks_ago)
            
            if w < 13:
                # Stage 1: Green/Stable
                level = "green"
                anemia_level = "normal"
                symptoms_dict = make_symptoms()
                notes = f"Routine check at week {w}. Hematology values stable."
                explanation = f"Vitals and conjunctival colour stable at week {w}."
                action_card = {"title": "Routine Care", "instruction": "Next routine ANC check in 4 weeks."}
            else:
                # Stage 2: Yellow/Watch (Developing Mild Anemia)
                level = "yellow"
                anemia_level = "mild"
                symptoms_dict = make_symptoms(fatigue=True)
                notes = f"Week {w}: Patient reports fatigue. Pallor scan reveals mild anemia. Prescribed iron supplements."
                explanation = f"Mild conjunctival pallor (anemia indicator) detected at week {w} with corresponding fatigue."
                action_card = {"title": "Iron Intake", "instruction": "Take daily iron/folic acid supplements. Eat iron-rich foods."}

            systolic = 110 + (w % 4)
            diastolic = 68 + (w % 3)
            weight = 54.0 + (w - 8) * 0.35
            fundal = float(w)
            fhr = 142 + (w % 4)

            # 1. Check-in
            db.add(Checkin(
                local_id=uuid.uuid4(), patient_id=p3.id, source="chat",
                symptoms=symptoms_dict,
                raw_transcript=f"Chat update at week {w}: " + (
                    "Everything is going well. I feel active." if level == "green" else
                    "I am feeling very tired and weak lately, even after sleeping."
                ),
                gestational_week_at_checkin=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 2. PPG BP Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p3.id, type="fingertip_ppg",
                result={"systolic": systolic, "diastolic": diastolic, "riskFlag": "green", "summary": "Normal BP"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 3. Pallor Anemia Scan
            db.add(Scan(
                local_id=uuid.uuid4(), patient_id=p3.id, type="pallor",
                result={"level": anemia_level, "confidence": 0.86, "riskFlag": level, "summary": f"{anemia_level.title()} Anaemia"},
                gestational_week_at_scan=w,
                client_created_at=event_date, created_at=event_date, synced_at=event_date
            ))

            # 4. Weekly Risk evaluation
            db.add(RiskEvent(
                patient_id=p3.id, level=level,
                explanation=explanation,
                action_card=action_card,
                trigger_sources=["scan", "checkin"],
                created_at=event_date + datetime.timedelta(minutes=5)
            ))

            # 5. Bi-weekly Clinical Readings
            if w % 2 == 0:
                db.add(ClinicalReading(
                    local_id=uuid.uuid4(), patient_id=p3.id, chw_id=chw1.id,
                    bp_systolic=systolic, bp_diastolic=diastolic, weight_kg=weight,
                    fundal_height_cm=fundal, fetal_heart_rate=fhr, proteinuria="none",
                    notes=notes,
                    client_created_at=event_date, created_at=event_date, synced_at=event_date
                ))

        await db.commit()
        print("Data seeding completed successfully!")

if __name__ == "__main__":
    asyncio.run(seed_data())
