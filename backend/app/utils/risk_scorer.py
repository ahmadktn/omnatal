from typing import Dict, Any, Optional

def evaluate_offline_risk(data: Dict[str, Any], ppg_status: str, pallor_status: str) -> Dict[str, Any]:
    """
    Granular risk assessment for GH, Anemia, and PPH.
    """
    symptoms = data.get("symptoms", {})
    vitals = data.get("vitals", {})
    gestational_week = data.get("gestational_week", 20)
    prior_preeclampsia = data.get("prior_preeclampsia", False)
    prior_pph = data.get("prior_pph", False)
    
    systolic = vitals.get("systolic", 0)
    diastolic = vitals.get("diastolic", 0)

    # 1. Gestational Hypertension (GH) & Preeclampsia Risk
    gh_risk = "low"
    if systolic >= 140 or diastolic >= 90:
        if gestational_week >= 20:
            if symptoms.get("headache") or symptoms.get("vision_blur") or symptoms.get("swelling"):
                gh_risk = "red" # Likely Preeclampsia
            else:
                gh_risk = "yellow" # Gestational Hypertension
        else:
            gh_risk = "yellow" # Chronic Hypertension
    elif ppg_status == "Elevated Signal":
        gh_risk = "yellow"
    elif prior_preeclampsia:
        gh_risk = "yellow" # Elevated baseline risk

    # 2. Anemia Risk
    anemia_risk = "low"
    if pallor_status == "Severe Anaemia":
        anemia_risk = "red"
    elif pallor_status == "Mild Anaemia":
        anemia_risk = "yellow"

    # 3. PPH Risk
    pph_risk = "low"
    if prior_pph:
        pph_risk = "yellow"
    if symptoms.get("bleeding"):
        pph_risk = "red"

    # Aggregate Risk Score
    risk_score = 0
    if gh_risk == "red" or anemia_risk == "red" or pph_risk == "red":
        risk_score = 10
        level = "red"
    elif gh_risk == "yellow" or anemia_risk == "yellow" or pph_risk == "yellow":
        risk_score = 5
        level = "yellow"
    else:
        risk_score = 0
        level = "green"

    # Construct Explanation
    concerns = []
    if gh_risk != "low": concerns.append("Elevated Blood Pressure")
    if anemia_risk != "low": concerns.append("Signs of Anemia")
    if pph_risk != "low": concerns.append("Postpartum Hemorrhage risk factors")
    
    if level == "red":
        explanation = f"CRITICAL: High risk signals for {', '.join(concerns)} detected."
        action_card = {
            "title": "Go to a health facility today!",
            "instruction": "Show this screen to your doctor immediately. Community Health Worker notified."
        }
    elif level == "yellow":
        explanation = f"WATCH: We detected mild risk factors related to {', '.join(concerns)}."
        action_card = {
            "title": "Watch carefully.",
            "instruction": "Rest, monitor symptoms, and check in again tomorrow morning."
        }
    else:
        explanation = "Your pregnancy metrics look stable. Keep up with daily check-ins."
        action_card = {
            "title": "Continue daily check-ins.",
            "instruction": "Your next regular ANC visit is on schedule."
        }

    return {
        "level": level,
        "explanation": explanation,
        "action_card": action_card,
        "risk_score": risk_score,
        "monitors": {
            "gh": gh_risk,
            "anemia": anemia_risk,
            "pph": pph_risk
        }
    }
