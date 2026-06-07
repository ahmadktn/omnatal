import api from './api';
import { Platform } from 'react-native';

export interface RegisterPayload {
  phone: string;
  password: string;
  role: 'patient' | 'chw';
  full_name: string;
  age?: number;
  gestational_week?: number;
  gravida?: number;
  parity?: number;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  role: string;
  user_id: string;
}

export interface RegisterResponse {
  id: string;
  phone: string;
  role: string;
  is_verified: boolean;
}

export const registerUser = async (
  data: RegisterPayload
): Promise<RegisterResponse> => {
  const response = await api.post(
    '/auth/register', data
  );
  return response.data;
};

export const loginUser = async (
  phone: string,
  password: string
): Promise<LoginResponse> => {
  const response = await api.post('/auth/login', {
    phone,
    password,
  });
  return response.data;
};

export const refreshAccessToken = async (
  refresh_token: string
): Promise<LoginResponse> => {
  const response = await api.post('/auth/refresh', {
    refresh_token,
  });
  return response.data;
};

export const logoutFromServer = async (
  refresh_token: string
): Promise<void> => {
  await api.post('/auth/logout', { refresh_token });
};

export const getMe = async (): Promise<any> => {
  const response = await api.get('/auth/me');
  const d = response.data;
  // Map snake_case to camelCase for the frontend User type
  return {
    id: d.id,
    fullName: d.full_name,
    phoneNumber: d.phone,
    role: d.role,
    isVerified: d.is_verified,
    // Role specific
    employeeId: d.employee_id,
    facilityName: d.facility_name,
    coverageArea: d.coverage_area,
    age: d.age,
    gestationalWeek: d.gestational_week,
    gravida: d.gravida,
    parity: d.parity
  };
};

export const saveToken = (token: string): void => {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem('omnatal_token', token);
    }
  } catch {}
};

export const saveRefreshToken = (
  token: string
): void => {
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem(
        'omnatal_refresh_token', token
      );
    }
  } catch {}
};

export const clearTokens = (): void => {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem('omnatal_token');
      localStorage.removeItem('omnatal_refresh_token');
      localStorage.removeItem('omnatal_user');
    }
  } catch {}
};
