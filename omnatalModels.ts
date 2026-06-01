// omnatalModels.ts - DAY 1: DATA MODELS & PATIENT INTERFACES

export interface BloodPressure {
  systolic: number;  
  diastolic: number; 
}

export interface VitalSigns {
  bloodPressure: BloodPressure;
  pulseRate: number;      
  hemoglobinLevel?: number; 
}

export interface ObstetricHistory {
  gravidity: number;      
  parity: number;         
  miscarriages: number;   
}

export interface ComprehensivePatientProfile {
  patientId: string;
  fullName: string;
  age: number;
  vitals: VitalSigns;
  history: ObstetricHistory;
}