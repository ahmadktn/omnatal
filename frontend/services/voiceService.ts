/**
 * voiceService.ts
 * 
 * This service handles communication with AI Voice APIs.
 * Default: Aethex (Voice)
 * Secondary: Yarn GPT (Back-end/Alternate)
 */

export type VoiceModel = 'aethex' | 'yarn-gpt';

import api from './api';

export interface WebRTCSession {
  session_id: string;
  ice_config: any;
}

export interface WebRTCAnswer {
  sdp: string;
  type: string;
  pc_id: string;
}

class VoiceService {
  async connect(): Promise<WebRTCSession> {
    const response = await api.post('/voice/connect');
    return response.data;
  }

  async sendOffer(session_id: string, sdp: string, type: string): Promise<WebRTCAnswer> {
    const response = await api.post('/voice/offer', {
      session_id,
      sdp,
      type
    });
    return response.data;
  }

  async finalize(session_id: string, patient_id: string, local_id: string): Promise<{ status: string; checkin_id: string; symptoms: any }> {
    const response = await api.post(`/voice/${session_id}/finalize`, {
      patient_id,
      local_id
    });
    return response.data;
  }
}

export const voiceService = new VoiceService();
