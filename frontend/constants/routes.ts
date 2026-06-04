// constants/routes.ts

export const Routes = {
  // Auth
  login: '/(auth)/login',
  verifyOtp: '/(auth)/verify-otp',
  splash: '/(auth)/splash',
  roleSelect: '/(auth)/role-select',
  registerPatient: '/(auth)/register-patient',
  registerCHW: '/(auth)/register-chw',

  // Patient tabs
  home: '/(patient)/home',
  checkIn: '/(patient)/check-in',
  scans: '/(patient)/scans',
  timeline: '/(patient)/timeline',
  profile: '/(patient)/profile',

  // Patient deep screens
  editProfile: '/(patient)/screens/edit-profile',
  voiceCheckIn: '/(patient)/screens/voice-checkin',
  chatCheckIn: '/(patient)/screens/chat-checkin',
  bpScan: '/(patient)/screens/bp-scan',
  anemiaScan: '/(patient)/screens/anemia-scan',
  riskDetail: '/(patient)/screens/risk-detail',
  healthCard: '/(patient)/screens/health-card',
  notifications: '/(patient)/screens/notifications',
  dailyHistory: '/(patient)/screens/daily-history',

  // CHW screens
  chwHome: '/(chw)/chw-home',
  patientDetail: '/(chw)/patient-detail',
  clinicalInput: '/(chw)/clinical-input',
} as const;