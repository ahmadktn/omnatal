// omnatalAiEngine.ts - UPDATED WITH HYPERTENSION LOGIC
import { triggerEmergencyAlert } from './omnatalAlertService';

interface PatientData {
  name: string;
  symptoms: {
    headache: boolean;
    vision_blur: boolean;
    swelling: boolean;
    bleeding: boolean;
    abdominal_pain: boolean;
    reduced_fetal_movement: boolean;
    fever: boolean;
    difficulty_breathing: boolean;
    fatigue: boolean;
  };
  prior_preeclampsia: boolean;
  prior_pph: boolean;
 
  vitals: { systolic: number; diastolic: number }; 
}

export async function evaluateOfflineRisk(data: PatientData, ppgStatus: string, pallorStatus: string) {
  const gestationalWeek = (data as any).gestational_week || 20;

  // 1. Gestational Hypertension (GH) & Preeclampsia Risk
  let ghRisk = "low";
  if (data.vitals.systolic >= 140 || data.vitals.diastolic >= 90) {
    if (gestationalWeek >= 20) {
      if (data.symptoms.headache || data.symptoms.vision_blur || data.symptoms.swelling) {
        ghRisk = "red"; // Likely Preeclampsia
      } else {
        ghRisk = "yellow"; // Gestational Hypertension
      }
    } else {
      ghRisk = "yellow"; // Chronic Hypertension
    }
  } else if (ppgStatus === "Elevated Signal") {
    ghRisk = "yellow";
  }

  // 2. Anemia Risk
  let anemiaRisk = "low";
  if (pallorStatus === "Severe Anaemia") {
    anemiaRisk = "red";
  } else if (pallorStatus === "Mild Anaemia") {
    anemiaRisk = "yellow";
  }

  // 3. PPH Risk
  let pphRisk = "low";
  if (data.prior_pph) {
    pphRisk = "yellow";
  }
  if (data.symptoms.bleeding) {
    pphRisk = "red";
  }

  // Aggregate Level
  let level = "GREEN";
  if (ghRisk === "red" || anemiaRisk === "red" || pphRisk === "red") {
    level = "RED";
  } else if (ghRisk === "yellow" || anemiaRisk === "yellow" || pphRisk === "yellow") {
    level = "YELLOW";
  }

  let explanation = "Your pregnancy metrics look stable. Keep up with daily check-ins.";
  let actionCard = { title: "Continue daily check-ins.", instruction: "Your next regular ANC visit is on schedule." };

  if (level === "YELLOW") {
    explanation = "We detected mild risk factors. Please rest and monitor your symptoms.";
    actionCard = { title: "Watch carefully.", instruction: "Rest, monitor symptoms, and check in again tomorrow morning." };
  } else if (level === "RED") {
    explanation = "Critical alert: High risk signals detected. Please visit a health facility today.";
    actionCard = { 
      title: "Go to a health facility today!", 
      instruction: "Show this screen to your doctor immediately. Community Health Worker notified." 
    };

    // --- DAY 6 INTEGRATION ---
    await triggerEmergencyAlert(data.name, explanation); 
  }

  return { 
    level, 
    explanation, 
    action_card: actionCard,
    monitors: {
      gh: ghRisk,
      anemia: anemiaRisk,
      pph: pphRisk
    }
  };
}
