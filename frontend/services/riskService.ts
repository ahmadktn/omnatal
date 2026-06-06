import api from './api';

export interface SymptomsInput {
  headache?: boolean;
  blurred_vision?: boolean;
  swollen_feet?: boolean;
  swollen_hands?: boolean;
  swollen_face?: boolean;
  abdominal_pain?: boolean;
  bleeding?: boolean;
  reduced_fetal_movement?: boolean;
  fever?: boolean;
  difficulty_breathing?: boolean;
  fatigue?: boolean;
  notes?: string;
}

export const evaluateRisk = async (
  symptoms: SymptomsInput
): Promise<any> => {
  const response = await api.post(
    '/risk/evaluate',
    symptoms
  );
  return response.data;
};

export const getLatestRisk = async (): Promise<any> => {
  const response = await api.get('/risk/latest');
  return response.data;
};

export const getRiskHistory = async (): Promise<any> => {
  const response = await api.get('/risk/history');
  return response.data;
};
