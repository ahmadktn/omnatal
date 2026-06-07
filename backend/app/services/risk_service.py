import json
from typing import Optional, Dict, Any
from app.schemas.risk import RiskEvaluateRequest, RiskEvaluateResponse
from app.utils.risk_scorer import evaluate_offline_risk
from app.services.cencori_service import cencori_service
from app.services.push_service import push_service
from app.models.user_patient import PatientProfile, CHWProfile, User
from app.models.events import AlertLog, DeviceToken
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID
from loguru import logger

SYSTEM_PROMPT = """
You are a clinical risk assessment engine for maternal health.
You assess risk for Preeclampsia, Postpartum Hemorrhage (PPH), and Gestational Hypertension.
You receive structured patient data and return a JSON risk assessment.
Be conservative — when in doubt, escalate the risk level.
Never diagnose. Always recommend professional consultation for yellow and red levels.

The input data will include:
- Symptoms: headache, vision blur, swelling, bleeding, abdominal pain, reduced fetal movement, fever, difficulty breathing, fatigue.
- rPPG (BP estimation) status.
- Conjunctival pallor (anemia) status.
- Obstetric history (e.g., prior preeclampsia).
- Current gestational week.

Analyze the combined risk. For example:
- Bleeding or Reduced Fetal Movement = HIGH RISK (RED).
- High BP (Elevated Signal) + Prior Preeclampsia = HIGH RISK (RED).
- Severe Anemia = HIGH RISK (RED).
- Mild Anemia + Fatigue = ELEVATED RISK (YELLOW).

Output format MUST be valid JSON:
{
  "level": "green" | "yellow" | "red",
  "explanation": "Detailed clinical reasoning in simple language.",
  "action_card": {
    "title": "Action title",
    "instruction": "What the patient should do"
  },
  "monitors": {
    "gh": "low" | "yellow" | "red",
    "anemia": "low" | "yellow" | "red",
    "pph": "low" | "yellow" | "red"
  },
  "trigger_sources": ["list", "of", "concerning", "signals"],
  "confidence_note": "AI analysis confidence level"
}
"""

class RiskService:
    async def evaluate_risk(self, payload: RiskEvaluateRequest, db: Optional[AsyncSession] = None, patient_id: Optional[UUID] = None) -> RiskEvaluateResponse:
        # Step 1: Rule-based pre-score (always runs, offline-safe)
        pre_score = evaluate_offline_risk(
            payload.model_dump(),
            payload.ppg_status or "Normal",
            payload.pallor_status or "Normal"
        )

        # Step 2: Call LLM for deeper analysis
        user_prompt = f"Patient Data: {payload.model_dump_json()}\nRule-based Score: {pre_score}"
        
        try:
            messages = [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ]
            
            ai_response_text = await cencori_service.chat(messages, temperature=0.1)
            
            if ai_response_text:
                if "```json" in ai_response_text:
                    ai_response_text = ai_response_text.split("```json")[1].split("```")[0].strip()
                elif "```" in ai_response_text:
                    ai_response_text = ai_response_text.split("```")[1].split("```")[0].strip()
                
                ai_data = json.loads(ai_response_text)
                
                levels = {"green": 0, "yellow": 1, "red": 2}
                if levels.get(ai_data["level"], 0) < levels.get(pre_score["level"], 0):
                    ai_data["level"] = pre_score["level"]
                    ai_data["explanation"] = f"(Safety override) {ai_data['explanation']}"
                
                response = RiskEvaluateResponse(
                    level=ai_data["level"],
                    explanation=ai_data["explanation"],
                    action_card=ai_data["action_card"],
                    trigger_sources=ai_data.get("trigger_sources"),
                    risk_score=pre_score["risk_score"],
                    confidence_note=ai_data.get("confidence_note"),
                    monitors=ai_data.get("monitors") or pre_score.get("monitors")
                )

                if response.level == "red" and db and patient_id:
                    await self._trigger_red_alert(patient_id, response.explanation, db)
                
                return response
        except Exception as e:
            logger.error(f"AI Risk Evaluation failed: {str(e)}")

        # Step 3: Fall back to rule-based output
        response = RiskEvaluateResponse(
            level=pre_score["level"],
            explanation=pre_score["explanation"],
            action_card=pre_score["action_card"],
            risk_score=pre_score["risk_score"],
            confidence_note="Calculated via rule-based engine (AI unavailable)",
            monitors=pre_score.get("monitors")
        )

        if response.level == "red" and db and patient_id:
            await self._trigger_red_alert(patient_id, response.explanation, db)
            
        return response

    async def _trigger_red_alert(self, patient_id: UUID, explanation: str, db: AsyncSession):
        # Find patient and their CHW
        result = await db.execute(select(PatientProfile).where(PatientProfile.id == patient_id))
        patient = result.scalar_one_or_none()
        
        if not patient or not patient.chw_id:
            return

        # Log the alert
        alert = AlertLog(
            patient_id=patient.id,
            chw_id=patient.chw_id,
            type="red_alert",
            status="pending",
            message=explanation
        )
        db.add(alert)
        await db.flush()

        # Find CHW device tokens
        result = await db.execute(
            select(DeviceToken)
            .join(CHWProfile, CHWProfile.user_id == DeviceToken.user_id)
            .where(CHWProfile.id == patient.chw_id)
        )
        tokens = [dt.token for dt in result.scalars().all()]

        if tokens:
            await push_service.send_red_alert(tokens, patient.full_name, patient.id)
            alert.status = "sent"
        else:
            alert.status = "failed (no tokens)"
            
        await db.commit()

risk_service = RiskService()
