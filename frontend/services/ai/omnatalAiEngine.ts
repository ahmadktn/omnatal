// omnatalAiEngine.ts - UPDATED WITH HYPERTENSION LOGIC
import { triggerEmergencyAlert } from './omnatalAlertService';

interface PatientData {
  name: string;
  symptoms: {
    headache: boolean;
    swelling: boolean;
    bleeding: boolean;
    vision_blur: boolean;
  };
  prior_preeclampsia: boolean;
  prior_pph: boolean;
 
  vitals: { systolic: number; diastolic: number }; 
}

export async function evaluateOfflineRisk(data: PatientData, ppgStatus: string, pallorStatus: string) {
  let riskScore = 0;

  // 1. Symptom Scoring
  if (data.symptoms.bleeding) riskScore += 4;
  if (data.symptoms.headache && data.symptoms.vision_blur) riskScore += 3;
  if (data.symptoms.swelling) riskScore += 1;

  // 2. SABON UPDATE: Gestational Hypertension Scoring
  // Idan BP >= 140/90, m
  if (data.vitals.systolic >= 140 || data.vitals.diastolic >= 90) {
    riskScore += 5; 
  }

  // 3. Existing AI Module Scoring
  if (ppgStatus === "Elevated Signal") {
    riskScore += (data.prior_preeclampsia) ? 3 : 2;
  }
  if (pallorStatus === "Severe Anaemia") riskScore += 4;
  if (pallorStatus === "Mild Anaemia") riskScore += 2;

  let level = "GREEN";
  let explanation = "Your pregnancy metrics look stable. Keep up with daily check-ins.";
  let actionCard = { title: "Continue daily check-ins.", instruction: "Your next regular ANC visit is on schedule." };

  if (riskScore >= 4 && riskScore < 7) {
    level = "YELLOW";
    explanation = "We detected mild risk factors like rising cardiovascular trends or mild anemia.";
    actionCard = { title: "Watch carefully.", instruction: "Rest, monitor symptoms, and check in again tomorrow morning." };
  } else if (riskScore >= 7) {
    level = "RED";
    explanation = "Critical alert: High risk signals for Preeclampsia, Severe Anaemia, or Hypertension detected.";
    actionCard = { 
      title: "Go to a health facility today!", 
      instruction: "Show this screen to your doctor immediately. Community Health Worker notified." 
    };

    // --- DAY 6 INTEGRATION ---
    await triggerEmergencyAlert(data.name, explanation); 
  }

  return { level, explanation, actionCard };
}
