import { RiskLevel } from '@/types';

export const DEV_MODE = false;

export const mockAuthResponse = {
  access_token: 'mock_token_dev',
  refresh_token: 'mock_refresh_dev',
  token_type: 'bearer',
  user: {
    id: 'mock_patient_001',
    full_name: 'Amina Yusuf',
    phone: '+2348012345678',
    role: 'patient',
    is_verified: true,
  },
};

export const mockCHWAuthResponse = {
  access_token: 'mock_token_chw_dev',
  refresh_token: 'mock_refresh_chw_dev',
  token_type: 'bearer',
  user: {
    id: 'mock_chw_001',
    full_name: 'Nurse Fatima',
    phone: '+2348098765432',
    role: 'chw',
    is_verified: true,
  },
};

export const mockRiskStatus = {
  level: 'watch' as RiskLevel,
  summary: 'BP slightly elevated. Monitor closely.',
  factors: [
    'Elevated BP reading',
    'Reported foot swelling',
    'Fatigue reported',
  ],
  action_card: 'Rest and monitor BP daily.',
  trigger_sources: ['checkin', 'bp_scan'],
  timestamp: new Date().toISOString(),
  last_updated: new Date().toISOString(),
};

export const mockPatientProfile = {
  id: 'mock_patient_001',
  full_name: 'Amina Yusuf',
  phone: '+2348012345678',
  role: 'patient',
  age: 28,
  weeks_pregnant: 20,
  previous_pregnancies: 0,
  previous_deliveries: 0,
  had_heavy_bleeding: false,
  had_high_bp: false,
  checkin_preference: 'voice',
  emergency_contact_name: 'Musa Yusuf',
  emergency_contact_phone: '+2348011111111',
  emergency_contact_relationship: 'Husband',
};

export const mockPatients = [
  {
    id: 'p001',
    full_name: 'Amina Yusuf',
    weeks_pregnant: 20,
    risk_level: 'act_now' as RiskLevel,
    last_checkin: '3 hours ago',
    phone: '+2348001111111',
  },
  {
    id: 'p002',
    full_name: 'Fatima Bello',
    weeks_pregnant: 32,
    risk_level: 'watch' as RiskLevel,
    last_checkin: 'Today 8:00 AM',
    phone: '+2348002222222',
  },
  {
    id: 'p003',
    full_name: 'Hauwa Musa',
    weeks_pregnant: 16,
    risk_level: 'low' as RiskLevel,
    last_checkin: 'Yesterday',
    phone: '+2348003333333',
  },
];
