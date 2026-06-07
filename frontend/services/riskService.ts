import api from './api';
import { getCachedRiskStatus, getRiskHistory as getLocalRiskHistory, saveRiskStatus } from '@/db/patientDb';
import { useAuthStore } from '@/store/authStore';
import { generateLocalId } from '@/utils/local-id';

export interface SymptomsInput {
  headache?: boolean;
  vision_blur?: boolean;
  swelling?: boolean;
  bleeding?: boolean;
  abdominal_pain?: boolean;
  reduced_fetal_movement?: boolean;
  fever?: boolean;
  difficulty_breathing?: boolean;
  fatigue?: boolean;
  notes?: string;
}

export interface VitalsInput {
  systolic?: number;
  diastolic?: number;
  heart_rate?: number;
}

export interface RiskEvaluateRequest {
  symptoms: SymptomsInput;
  vitals?: VitalsInput;
  ppg_status?: string;
  pallor_status?: string;
  prior_preeclampsia?: boolean;
  prior_pph?: boolean;
  gestational_week?: number;
}

export const evaluateRisk = async (
  data: RiskEvaluateRequest
): Promise<any> => {
  const response = await api.post(
    '/risk/evaluate',
    data
  );
  return response.data;
};
export const getLatestRisk = async (): Promise<any> => {
  const user = useAuthStore.getState().user;
  const patientId = user?.id;

  try {
    const response = await api.get('/risk/latest');
    const data = response.data;
    if (data && patientId) {
      // Standardize data for local cache
      const riskEvent = {
        ...data,
        id: data.id || generateLocalId(),
        level: data.level,
        summary: data.explanation,
        factors: data.trigger_sources || [],
        action_card: data.action_card,
        trigger_sources: data.trigger_sources || [],
        timestamp: data.created_at || new Date().toISOString(),
        last_updated: data.created_at || new Date().toISOString(),
      };

      // Background save to local DB
      saveRiskStatus(patientId, riskEvent).catch(console.error);
    }
    return data;
  } catch (error) {

    console.warn('getLatestRisk API failed, falling back to local DB');
    if (patientId) {
      const cached = await getCachedRiskStatus(patientId);
      if (cached) {
        return {
          ...cached,
          created_at: cached.timestamp,
        };
      }
    }
    throw error;
  }
};

export const getRiskHistory = async (): Promise<any> => {
  const user = useAuthStore.getState().user;
  const patientId = user?.id;

  try {
    const response = await api.get('/risk/history');
    return response.data;
  } catch (error) {
    console.warn('getRiskHistory API failed, falling back to local DB');
    if (patientId) {
      const localHistory = await getLocalRiskHistory(patientId);
      return localHistory.map(h => ({
        ...h,
        created_at: h.timestamp,
      }));
    }
    throw error;
  }
};
