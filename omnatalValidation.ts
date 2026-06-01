// omnatalValidation.ts - DAY 2: DATA PRE-PROCESSING & VALIDATION
import { ComprehensivePatientProfile } from "./omnatalModels";

export interface ValidationResult {
  isValid: boolean;
  errorMessage?: string;
}

export function validatePregnancyData(profile: ComprehensivePatientProfile): ValidationResult {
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

  return { isValid: true };
}