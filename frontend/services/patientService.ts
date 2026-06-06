import api from './api';

export interface PatientProfileUpdate {
  full_name?: string;
  age?: number;
  weeks_pregnant?: number;
  previous_pregnancies?: number;
  previous_deliveries?: number;
  had_heavy_bleeding?: boolean;
  had_high_bp?: boolean;
  checkin_preference?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
}

export const getProfile = async (): Promise<any> => {
  const response = await api.get('/patient/profile');
  return response.data;
};

export const updateProfile = async (
  data: PatientProfileUpdate
): Promise<any> => {
  const response = await api.put(
    '/patient/profile',
    data
  );
  return response.data;
};
