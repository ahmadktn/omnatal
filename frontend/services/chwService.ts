import api from './api';

export interface ClinicalReadingPayload {
  bp_systolic: number;
  bp_diastolic: number;
  weight_kg: number;
  fundal_height_cm: number;
  fetal_heart_rate: number;
  proteinuria: string;
  notes: string;
  local_id: string;
  client_created_at: string;
}

const mapPatientListItem = (p: any) => ({
  id: p.id,
  fullName: p.full_name,
  gestationalWeek: p.gestational_week,
  riskStatus: p.latest_risk_level || 'green',
  riskLevel: p.latest_risk_level || 'green', // For compatibility
  lastCheckIn: p.last_check_in,
  profilePhoto: p.profile_photo,
});

const mapPatientDetail = (p: any) => ({
  ...p,
  fullName: p.full_name,
  gestationalWeek: p.gestational_week,
  riskLevel: p.latest_risk_level || 'green',
  riskStatus: p.latest_risk_level || 'green',
  phoneNumber: p.phone, // Assuming phone might be needed for handleCall
  timeline: (p.timeline || []).map((t: any) => ({
    ...t,
    level: t.level || 'green'
  }))
});

export const chwService = {
  getPatients: async (): Promise<any> => {
    const response = await api.get('/chw/patients');
    return (response.data || []).map(mapPatientListItem);
  },

  getPatientDetail: async (patientId: string): Promise<any> => {
    const response = await api.get(`/chw/patients/${patientId}`);
    return mapPatientDetail(response.data);
  },

  submitReading: async (patientId: string, data: ClinicalReadingPayload): Promise<any> => {
    const response = await api.post(`/chw/patients/${patientId}/clinical-readings`, data);
    return response.data;
  },

  getCHWAlerts: async (): Promise<any> => {
    const response = await api.get('/chw/alerts');
    return response.data;
  }
};
