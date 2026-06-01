from typing import Dict, Any, Optional

def evaluate_offline_risk(data: Dict[str, Any], ppg_status: str, pallor_status: str) -> Dict[str, Any]:
    """
    Mirror of evaluateOfflineRisk from omnatalAiEngine.ts
    """
    risk_score = 0
    symptoms = data.get("symptoms", {})

    if symptoms.get("bleeding"):
        risk_score += 4
    if symptoms.get("headache") and symptoms.get("vision_blur"):
        risk_score += 3
    if symptoms.get("swelling"):
        risk_score += 1

    if ppg_status == "Elevated Signal":
        risk_score += 3 if data.get("prior_preeclampsia") else 2

    if pallor_status == "Severe Anaemia":
        risk_score += 4
    elif pallor_status == "Mild Anaemia":
        risk_score += 2

    level = "GREEN"
    explanation = "Your pregnancy metrics look stable. Keep up with daily check-ins."
    action_card = {
        "title": "Continue daily check-ins.",
        "instruction": "Your next regular ANC visit is on schedule."
    }

    if 4 <= risk_score < 7:
        level = "YELLOW"
        explanation = "We detected mild risk factors like rising cardiovascular trends or mild anemia."
        action_card = {
            "title": "Watch carefully.",
            "instruction": "Rest, monitor symptoms, and check in again tomorrow morning."
        }
    elif risk_score >= 7:
        level = "RED"
        explanation = "Critical alert: High risk signals for preeclampsia or severe anemia detected."
        action_card = {
            "title": "Go to a health facility today!",
            "instruction": "Show this screen to your doctor immediately. Community Health Worker notified."
        }

    return {
        "level": level.lower(),
        "explanation": explanation,
        "action_card": action_card,
        "risk_score": risk_score
    }
