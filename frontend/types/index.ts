// types/index.ts

export type UserRole = 'patient' | 'chw';

export type RiskLevel = 'low' | 'watch' | 'act_now';

export type CheckInType = 'voice' | 'chat';

export type AnemiaLevel = 'normal' | 'mild' | 'severe';

export interface User {
  id: string;
  fullName: string;
  phoneNumber: string;
  role: UserRole;
  profilePhoto?: string;
}

export interface Patient extends User {
  role: 'patient';
  age: number;
  weeksPregnant: number;
  previousPregnancies: number;
  previousDeliveries: number;
  hadHeavyBleeding: boolean;
  hadHighBP: boolean;
  checkInPreference: CheckInType;
  emergencyContact: EmergencyContact;
}

export interface CHW extends User {
  role: 'chw';
  employeeId: string;
  facilityName: string;
}

export interface EmergencyContact {
  name: string;
  phoneNumber: string;
  relationship: string;
}

export interface RiskStatus {
  level: RiskLevel;
  summary: string;
  factors: string[];
  timestamp: string;
  lastUpdated: string;
}

export interface BPScanResult {
  id: string;
  systolic: number;
  diastolic: number;
  heartRate: number;
  riskFlag: RiskLevel;
  summary: string;
  timestamp: string;
  synced: boolean;
}

export interface AnemiaScanResult {
  id: string;
  level: AnemiaLevel;
  confidence: number;
  riskFlag: RiskLevel;
  summary: string;
  timestamp: string;
  synced: boolean;
}

export interface CheckIn {
  id: string;
  type: CheckInType;
  summary: string;
  riskLevel: RiskLevel;
  transcript?: string;
  timestamp: string;
  synced: boolean;
}

export interface ClinicalReading {
  id: string;
  patientId: string;
  chwId: string;
  bpSystolic: number;
  bpDiastolic: number;
  weightKg: number;
  fundalHeightCm: number;
  fetalHeartRate: number;
  notes: string;
  timestamp: string;
  synced: boolean;
}

export interface PatientSummary {
  id: string;
  fullName: string;
  weeksPregnant: number;
  riskStatus: RiskLevel;
  lastCheckIn: string;
  profilePhoto?: string;
}

export interface Notification {
  id: string;
  type: 'alert' | 'reminder' | 'result';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  navigateTo?: string;
}

export interface TimelineEvent {
  id: string;
  type: 'checkin' | 'bp_scan' | 'anemia_scan' | 'clinical' | 'risk_change';
  title: string;
  summary: string;
  riskLevel: RiskLevel;
  timestamp: string;
}