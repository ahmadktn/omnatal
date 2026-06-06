import api from './api';

export interface SyncPushPayload {
  checkins?: any[];
  scans?: any[];
  risk_events?: any[];
  clinical_readings?: any[];
}

export interface SyncPullResponse {
  checkins: any[];
  scans: any[];
  risk_events: any[];
  clinical_readings: any[];
  last_synced: string;
}

export const syncPush = async (
  payload: SyncPushPayload
): Promise<any> => {
  const response = await api.post('/sync', payload);
  return response.data;
};

export const syncPull = async (): Promise<SyncPullResponse> => {
  const response = await api.get('/sync/pull');
  return response.data;
};
