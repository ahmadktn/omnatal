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
      return response.data.map((p: any) => ({
        id: p.id,
        fullName: p.full_name,
        gestationalWeek: p.gestational_week,
        riskStatus: p.latest_risk_level,
        lastCheckIn: p.last_check_in,
        profilePhoto: p.profile_photo
      }));
    } catch (error) {
      console.error('Failed to fetch patients:', error);
      return [];
    }
  },

  /**
   * Get full details for a specific patient
   */
  async getPatientDetail(id: string): Promise<any> {
    try {
      const response = await api.get(`/chw/patients/${id}`);
      const p = response.data;
      return {
        id: p.id,
        fullName: p.full_name,
        age: p.age,
        gestationalWeek: p.gestational_week,
        gravida: p.gravida,
        parity: p.parity,
        priorPph: p.prior_pph,
        priorPreeclampsia: p.prior_preeclampsia,
        priorGestaHtn: p.prior_gesta_htn,
        kinName: p.kin_name,
        kinPhone: p.kin_phone,
        kinRelationship: p.kin_relationship,
        checkInPreference: p.checkin_preference,
        profilePhoto: p.profile_photo,
        riskLevel: p.latest_risk_level,
        timeline: p.timeline
      };
    } catch (error) {
      console.error('Failed to fetch patient detail:', error);
      throw error;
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
