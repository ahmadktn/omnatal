import json
from typing import Optional, Dict, Any
from app.schemas.risk import RiskEvaluateRequest, RiskEvaluateResponse
from app.utils.risk_scorer import evaluate_offline_risk
from app.services.cencori_service import cencori_service
from loguru import logger

SYSTEM_PROMPT = """
You are a clinical risk assessment engine for maternal health.
You assess risk for preeclampsia, postpartum hemorrhage, and gestational hypertension.
You receive structured patient data and return a JSON risk assessment.
Be conservative — when in doubt, escalate the risk level.
Never diagnose. Always recommend professional consultation for yellow and red levels.

The input data will include symptoms, rPPG (BP estimation) status, and conjunctival pallor (anemia) status.

Output format MUST be valid JSON:
{
  "level": "green" | "yellow" | "red",
  "explanation": "Detailed clinical reasoning in simple language.",
  "action_card": {
    "title": "Action title",
    "instruction": "What the patient should do"
  },
  "trigger_sources": ["list", "of", "concerning", "signals"],
  "confidence_note": "AI analysis confidence level"
}
"""

class RiskService:
    async def evaluate_risk(self, payload: RiskEvaluateRequest) -> RiskEvaluateResponse:
        # Step 1: Rule-based pre-score (always runs, offline-safe)
        pre_score = evaluate_offline_risk(
            payload.model_dump(),
            payload.ppg_status or "Normal",
            payload.pallor_status or "Normal"
        )

        # Step 2: Call LLM for deeper analysis
        # We always call it if we are online to provide richer explanation,
        # but the rule-based score is our baseline.
        
        user_prompt = f"Patient Data: {payload.model_dump_json()}\nRule-based Score: {pre_score}"
        
        try:
            messages = [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_prompt}
            ]
            
            ai_response_text = await cencori_service.chat(messages, temperature=0.1)
            
            if ai_response_text:
                # Extract JSON if it's wrapped in backticks
                if "```json" in ai_response_text:
                    ai_response_text = ai_response_text.split("```json")[1].split("```")[0].strip()
                elif "```" in ai_response_text:
                    ai_response_text = ai_response_text.split("```")[1].split("```")[0].strip()
                
                ai_data = json.loads(ai_response_text)
                
                # Merge AI reasoning with rule-based level if AI is less conservative
                # If rule-based says RED but AI says YELLOW, we stay RED (safety first)
                levels = {"green": 0, "yellow": 1, "red": 2}
                if levels.get(ai_data["level"], 0) < levels.get(pre_score["level"], 0):
                    ai_data["level"] = pre_score["level"]
                    ai_data["explanation"] = f"(Safety override) {ai_data['explanation']}"
                
                return RiskEvaluateResponse(
                    level=ai_data["level"],
                    explanation=ai_data["explanation"],
                    action_card=ai_data["action_card"],
                    trigger_sources=ai_data.get("trigger_sources"),
                    risk_score=pre_score["risk_score"],
                    confidence_note=ai_data.get("confidence_note")
                )
        except Exception as e:
            logger.error(f"AI Risk Evaluation failed: {str(e)}")

        # Step 3: Fall back to rule-based output
        return RiskEvaluateResponse(
            level=pre_score["level"],
            explanation=pre_score["explanation"],
            action_card=pre_score["action_card"],
            risk_score=pre_score["risk_score"],
            confidence_note="Calculated via rule-based engine (AI unavailable)"
        )

risk_service = RiskService()
