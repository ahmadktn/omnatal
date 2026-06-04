// services/mockData.ts
import { Patient, PatientSummary, BPScanResult, AnemiaScanResult, CheckIn, TimelineEvent } from '../types';

export const MOCK_PATIENT: Patient = {
  id: 'p1',
  fullName: 'Sarah Johnson',
  phoneNumber: '+234 801 234 5678',
  role: 'patient',
  age: 24,
  gestationalWeek: 28,
  gravida: 1,
  parity: 1,
  priorPph: false,
  priorPreeclampsia: true,
  priorGestaHtn: false,
  kinName: 'David Johnson',
  kinPhone: '+234 801 987 6543',
  kinRelationship: 'Husband',
  checkInPreference: 'voice'
};

export const MOCK_PATIENT_SUMMARIES: PatientSummary[] = [
  {
    id: 'p1',
    fullName: 'Sarah Johnson',
    gestationalWeek: 28,
    riskStatus: 'yellow',
    lastCheckIn: new Date().toISOString()
  },
  {
    id: 'p2',
    fullName: 'Amara Okafor',
    gestationalWeek: 12,
    riskStatus: 'green',
    lastCheckIn: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: 'p3',
    fullName: 'Zainab Musa',
    gestationalWeek: 34,
    riskStatus: 'red',
    lastCheckIn: new Date(Date.now() - 3600000).toISOString()
  }
];

export const MOCK_BP_SCANS: BPScanResult[] = [
  {
    localId: 'local-bp1',
    patientId: 'p1',
    systolic: 145,
    diastolic: 95,
    heartRate: 82,
    riskFlag: 'yellow',
    summary: 'Slightly elevated blood pressure.',
    timestamp: new Date().toISOString(),
    synced: true
  }
];

export const MOCK_ANEMIA_SCANS: AnemiaScanResult[] = [
  {
    localId: 'local-an1',
    patientId: 'p1',
    level: 'mild',
    confidence: 0.85,
    riskFlag: 'yellow',
    summary: 'Mild anemia detected.',
    timestamp: new Date().toISOString(),
    synced: true
  }
];

export const MOCK_CHECKINS: CheckIn[] = [
  {
    localId: 'local-c1',
    patientId: 'p1',
    type: 'voice',
    summary: 'Patient reports mild headaches but no swelling.',
    riskLevel: 'yellow',
    transcript: 'I have been having some headaches lately, especially in the afternoon...',
    symptoms: { headache: true, swelling: false },
    timestamp: new Date().toISOString(),
    synced: true
  }
];

export const MOCK_TIMELINE: TimelineEvent[] = [
  {
    id: 't1',
    type: 'bp_scan',
    title: 'Blood Pressure Scan',
    summary: '145/95 mmHg - Yellow',
    riskLevel: 'yellow',
    timestamp: new Date().toISOString()
  },
  {
    id: 't2',
    type: 'checkin',
    title: 'Voice Check-in',
    summary: 'Patient reports mild headaches.',
    riskLevel: 'yellow',
    timestamp: new Date(Date.now() - 3600000).toISOString()
  }
];
