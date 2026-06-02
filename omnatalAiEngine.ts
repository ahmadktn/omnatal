// omnatalAiEngine.ts - Updated with Emergency Alert Integration
import { triggerEmergencyAlert } from './omnatalAlertService'; // Import alert service

interface PatientData {
  name: string; // Mun kara sunan patient din don alert service ya gane wa za'a tura
  symptoms: {
    headache: boolean;
    swelling: boolean;
    bleeding: boolean;
    vision_blur: boolean;
  };
  prior_preeclampsia: boolean;
  prior_pph: boolean;
}

export async function evaluateOfflineRisk(data: PatientData, ppgStatus: string, pallorStatus: string) {
  let riskScore = 0;

  if (data.symptoms.bleeding) riskScore += 4;
  if (data.symptoms.headache && data.symptoms.vision_blur) riskScore += 3;
  if (data.symptoms.swelling) riskScore += 1;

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
    explanation = "Critical alert: High risk signals for preeclampsia or severe anemia detected.";
    actionCard = { 
      title: "Go to a health facility today!", 
      instruction: "Show this screen to your doctor immediately. Community Health Worker notified." 
    };

    // --- DAY 6 INTEGRATION: Tura Alert idan RED ne ---
    await triggerEmergencyAlert(data.name, explanation); 
  }

  return { level, explanation, actionCard };
}