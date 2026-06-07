// constants/routes.ts

export const Routes = {
  // Auth
  login: '/login',
  verifyOtp: '/verify-otp',
  splash: '/splash',
  roleSelect: '/role-select',
  registerPatient: '/register-patient',
  registerCHW: '/register-chw',

  // Patient tabs
  home: '/',
  checkIn: '/check-in',
  scans: '/scans',
  timeline: '/timeline',
  profile: '/profile',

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
  chwHome: '/(chw)', 
  patientDetail: '/(chw)/patient-detail',
  clinicalInput: '/(chw)/clinical-input',
} as const;