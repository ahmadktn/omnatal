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
  home: '/home',
  checkIn: '/check-in',
  scans: '/scans',
  timeline: '/timeline',
  profile: '/profile',

  // Patient deep screens
  editProfile: '/screens/edit-profile',
  voiceCheckIn: '/screens/voice-checkin',
  chatCheckIn: '/screens/chat-checkin',
  bpScan: '/screens/bp-scan',
  anemiaScan: '/screens/anemia-scan',
  riskDetail: '/screens/risk-detail',
  healthCard: '/screens/health-card',
  notifications: '/screens/notifications',
  dailyHistory: '/screens/daily-history',

  // CHW screens
  chwHome: '/(chw)/', // Use group name to disambiguate from root index
  patientDetail: '/patient-detail',
  clinicalInput: '/clinical-input',
} as const;