// omnatalValidation.ts - FINAL DAY 5 INTEGRATION
import { ComprehensivePatientProfile } from "./omnatalModels";
import { calculateRisk } from "./omnatalRiskEngine";
import { triggerEmergencyAlert } from "./omnatalAlertService"; // Sabon import

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
  risk?: { riskLevel: string; message: string } | null;
}

export async function processAndAssessRisk(profile: ComprehensivePatientProfile): Promise<ValidationResult> {
  // 1. Validation Logic
  if (profile.age < 12 || profile.age > 55) {
    return { isValid: false, errorMessage: "Critical Error: Invalid reproductive age entered." };
  }
  if (profile.vitals.bloodPressure.systolic < 70 || profile.vitals.bloodPressure.systolic > 250) {
    return { isValid: false, errorMessage: "Critical Error: Systolic blood pressure is out of physiological range." };
  }
  if (profile.vitals.bloodPressure.diastolic < 40 || profile.vitals.bloodPressure.diastolic > 150) {
    return { isValid: false, errorMessage: "Critical Error: Diastolic blood pressure is out of physiological range." };
  }
  if (profile.history.parity > profile.history.gravidity) {
    return { isValid: false, errorMessage: "Data Inconsistency: Parity cannot be greater than total gravidity." };
  }

  // 2. Risk Assessment Logic
  const riskAssessment = calculateRisk({
    bp_systolic: profile.vitals.bloodPressure.systolic,
    bp_diastolic: profile.vitals.bloodPressure.diastolic,
    headache: 'none', 
    pallor_level: 'normal'
  });

  // 3. Emergency Alert Trigger
  if (riskAssessment.riskLevel === 'red') {
    await triggerEmergencyAlert(profile.name, riskAssessment.message);
  }

  return { isValid: true, risk: riskAssessment };
}