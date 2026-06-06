import api from './api';

export interface ClinicalReadingPayload {
  bp_systolic: number;
  bp_diastolic: number;
  weight_kg: number;
  fundal_height_cm: number;
  fetal_heart_rate: number;
  proteinuria: boolean;
  notes: string;
}

export const chwService = {
  getPatients: async (): Promise<any> => {
    const response = await api.get('/chw/patients');
    return response.data;
  },

  getPatientDetail: async (patientId: string): Promise<any> => {
    const response = await api.get(`/chw/patients/${patientId}`);
    return response.data;
  },

  submitReading: async (patientId: string, data: ClinicalReadingPayload): Promise<any> => {
    const response = await api.post(`/chw/patients/${patientId}/readings`, data);
    return response.data;
  },

  getCHWAlerts: async (): Promise<any> => {
    const response = await api.get('/chw/alerts');
    return response.data;
  }
};
