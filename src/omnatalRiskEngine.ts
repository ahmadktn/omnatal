// omnatalRiskEngine.ts - Cosmologic Team[cite: 9]

export interface PatientData {
  bp_systolic: number;
  bp_diastolic: number;
  headache: 'none' | 'mild' | 'severe';
  pallor_level: 'normal' | 'mild' | 'severe';
}

export const calculateRisk = (data: PatientData) => {
  let riskLevel = 'green';
  let message = 'Patient condition is stable.';

  // Logic na Preeclampsia[cite: 7]
  if (data.bp_systolic >= 140 || data.bp_diastolic >= 90) {
    if (data.headache === 'severe') {
      riskLevel = 'red';
      message = 'High risk: Severe Hypertension and Headache detected.';
    }
  }

  // Logic na Anaemia[cite: 7]
  if (data.pallor_level === 'severe') {
    riskLevel = 'red';
    message = 'High risk: Severe Anaemia detected.';
  }

  return { riskLevel, message };
};