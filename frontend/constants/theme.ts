// constants/theme.ts

import { Platform } from 'react-native';

export const Colors = {
  // Brand Colors
  primary: '#7B2D5E', // Deep Berry
  primaryLight: '#FCE7F3',
  primaryDark: '#5D2147',
  
  secondary: '#2C3E6B', // Deep Navy
  secondaryLight: '#E0E7FF',
  secondaryDark: '#1E293B',

  // UI Colors
  background: '#FDFCFD',
  surface: '#FFFFFF',
  surfaceAlt: '#F9F5F7',
  
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#9CA3AF',
  
  border: '#F3F4F6',
  borderDark: '#E5E7EB',

  // Status Colors
  success: '#059669',
  warning: '#D97706',
  danger: '#DC2626',
  info: '#2563EB',

  // Risk levels (Refined)
  riskLow: '#ECFDF5',
  riskLowText: '#059669',
  riskLowBorder: '#A7F3D0',
  
  riskWatch: '#FFFBEB',
  riskWatchText: '#D97706',
  riskWatchBorder: '#FDE68A',
  
  riskActNow: '#FEF2F2',
  riskActNowText: '#DC2626',
  riskActNowBorder: '#FECACA',

  overlay: 'rgba(0, 0, 0, 0.5)',
  glass: 'rgba(255, 255, 255, 0.8)',
} as const;

export const FontFamily = {
  // Body (Inter)
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  // Display (Fraunces)
  display: 'Fraunces_700Bold_Italic',
  displayRegular: 'Fraunces_400Regular_Italic',
} as const;

export const FontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 20,
  xl: 24,
  xxl: 32,
  display: 40,
  huge: 48,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const Radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const Shadow = {
  none: {
    shadowColor: 'transparent',
    elevation: 0,
  },
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  xl: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
  },
} as const;

// Helper for animations and smoothness
export const Timing = {
  quick: 200,
  normal: 350,
  slow: 500,
} as const;

export const getRiskColors = (level: string) => {
  switch (level) {
    case 'low':
    case 'green':
      return {
        bg: Colors.riskLow,
        text: Colors.riskLowText,
        border: Colors.riskLowBorder,
        label: 'LOW RISK',
        color: Colors.success,
      };
    case 'watch':
    case 'yellow':
      return {
        bg: Colors.riskWatch,
        text: Colors.riskWatchText,
        border: Colors.riskWatchBorder,
        label: 'WATCH',
        color: Colors.warning,
      };
    case 'act_now':
    case 'red':
      return {
        bg: Colors.riskActNow,
        text: Colors.riskActNowText,
        border: Colors.riskActNowBorder,
        label: 'ACT NOW',
        color: Colors.danger,
      };
    default:
      return {
        bg: Colors.riskLow,
        text: Colors.riskLowText,
        border: Colors.riskLowBorder,
        label: 'UNKNOWN',
        color: Colors.textMuted,
      };
  }
};
