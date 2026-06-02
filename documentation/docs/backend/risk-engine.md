# Risk Engine Deep Dive

Omnatal uses a hybrid risk assessment engine designed to provide immediate, reliable feedback offline, while leveraging advanced AI for deeper clinical reasoning when a connection is available.

## 🧠 Hybrid Architecture

The Risk Engine operates in three sequential steps:

### 1. Rule-Based Pre-Scoring (Always Runs)
The `evaluate_offline_risk` utility serves as the "Safety First" layer. It mirrors the logic found in the mobile app, ensuring consistency between local and server-side assessments.
- **Inputs:** Symptoms (bleeding, headache, vision blur, swelling), rPPG status (BP estimate), and Pallor status (Anemia level).
- **Output:** A numeric `risk_score` and a base `level` (GREEN, YELLOW, RED).
- **Role:** Provides an immediate baseline and acts as a safety floor.

### 2. AI Clinical Reasoning (Online Only)
When an internet connection is available, the backend sends the patient's full context and the rule-based score to an LLM (via the Cencori service).
- **Context:** Includes the raw symptoms, scan results, and the rule-based assessment.
- **Instructions:** The AI is instructed to be conservative, never diagnose, and return a structured JSON response.
- **Safety Override:** If the AI attempts to downgrade a risk level provided by the rule-based engine (e.g., AI says GREEN but Rules say RED), the engine **overrides** the AI and maintains the higher risk level.

### 3. Fallback Mechanism
If the AI service is unavailable or times out, the system gracefully falls back to the results of the Rule-Based engine, ensuring the user always receives a valid assessment.

## 📊 Scoring Logic

The scoring system is weighted towards high-risk "Red Flag" symptoms:

| Factor | Weight |
| --- | --- |
| **Vaginal Bleeding** | +4 |
| **Severe Headache + Blurred Vision** | +3 |
| **Elevated BP Signal (rPPG)** | +2 (+3 if history of preeclampsia) |
| **Severe Anaemia (Pallor)** | +4 |
| **Mild Anaemia (Pallor)** | +2 |
| **General Swelling** | +1 |

### Thresholds
- **GREEN (0-3):** Low risk. Continue monitoring.
- **YELLOW (4-6):** Elevated risk. Monitor closely, rest, and re-evaluate.
- **RED (7+):** High risk. Immediate medical attention required.

## 🚨 Red Alert System
When a **RED** level is reached, the `RiskService` automatically triggers an emergency workflow:
1.  **Persistence:** Logs the alert in the `AlertLog` table.
2.  **Notification:** Identifies the assigned Community Health Worker (CHW).
3.  **Push Notification:** Sends a high-priority push notification to all devices registered to that CHW via the Expo Push service.
4.  **UI Guidance:** Surfaces immediate "Go to Hospital" instructions and emergency contact buttons to the patient.

## 📂 Key Files
- `backend/app/utils/risk_scorer.py`: Rule-based logic.
- `backend/app/services/risk_service.py`: Orchestration and AI integration.
- `backend/app/schemas/risk.py`: Input/Output definitions.
