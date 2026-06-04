// services/chwService.ts
import api from './api';
import { patientDb } from '../db/patientDb';
import { syncQueue } from '../db/syncQueue';
import { PatientSummary, ClinicalReading } from '../types';

export const chwService = {
  /**
   * Get list of assigned patients
   */
  async getPatients(): Promise<PatientSummary[]> {
    try {
      const response = await api.get('/chw/patients');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch patients:', error);
      return [];
    }
  },

  /**
   * Submit a clinical reading for a patient
   */
  async submitReading(reading: Omit<ClinicalReading, 'localId' | 'synced'>) {
    const localId = crypto.randomUUID();
    const fullReading: ClinicalReading = { ...reading, localId, synced: false };

    // 1. Save locally
    await patientDb.saveClinicalReading(fullReading);

    try {
      // 2. Try to sync
      const response = await api.post(`/chw/patients/${reading.patientId}/clinical-readings`, {
        local_id: localId,
        patient_id: reading.patientId,
        chw_id: reading.chwId,
        bp_systolic: reading.bpSystolic,
        bp_diastolic: reading.bpDiastolic,
        weight_kg: reading.weightKg,
        fundal_height_cm: reading.fundalHeightCm,
        fetal_heart_rate: reading.fetalHeartRate,
        proteinuria: reading.proteinuria,
        notes: reading.notes,
        client_created_at: reading.timestamp
      });
      
      // 3. Update local sync status
      await patientDb.saveClinicalReading({ ...fullReading, id: response.data.id, synced: true });
      return response.data;
    } catch (error) {
      // 4. Enqueue for background sync
      await syncQueue.enqueue('CREATE', 'clinical_readings', localId, fullReading);
      throw error;
    }
  }
};
