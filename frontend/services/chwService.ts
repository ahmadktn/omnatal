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

export const getPatients = async (): Promise<any> => {
  const response = await api.get('/chw/patients');
  return response.data;
};

export const getPatientDetail = async (
  patientId: string
): Promise<any> => {
  const response = await api.get(
    `/chw/patients/${patientId}`
  );
  return response.data;
};

export const addClinicalReading = async (
  patientId: string,
  data: ClinicalReadingPayload
): Promise<any> => {
  const response = await api.post(
    `/chw/patients/${patientId}/readings`,
    data
  );
  return response.data;
};

export const getCHWAlerts = async (): Promise<any> => {
  const response = await api.get('/chw/alerts');
  return response.data;
};
