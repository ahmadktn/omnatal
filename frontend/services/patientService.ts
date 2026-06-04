// services/patientService.ts
import api from './api';
import { patientDb } from '../db/patientDb';
import { syncQueue } from '../db/syncQueue';
import { Patient, BPScanResult, AnemiaScanResult, CheckIn } from '../types';

export const patientService = {
  /**
   * Get patient profile
   */
  async getProfile(id: string): Promise<Patient | null> {
    try {
      const response = await api.get('/patients/profile');
      const patientData = response.data;
      
      // Map backend response to frontend type
      const patient: Patient = {
        id: patientData.id,
        fullName: patientData.full_name,
        phoneNumber: '', // Backend response might not have phone in profile
        role: 'patient',
        age: patientData.age,
        gestationalWeek: patientData.gestational_week,
        gravida: patientData.gravida,
        parity: patientData.parity,
        priorPph: patientData.prior_pph,
        priorPreeclampsia: patientData.prior_preeclampsia,
        priorGestaHtn: patientData.prior_gesta_htn,
        kinName: patientData.kin_name,
        kinPhone: patientData.kin_phone,
        kinRelationship: patientData.kin_relationship,
        checkInPreference: patientData.checkin_preference
      };
      
      await patientDb.savePatient(patient);
      return patient;
    } catch (error) {
      console.warn('Offline: Fetching profile from local DB');
      return await patientDb.getPatient(id);
    }
  },

  /**
   * Push all local changes to the server in one batch
   */
  async pushSync() {
    const queue = await syncQueue.getQueue();
    if (queue.length === 0) return;

    const syncPayload: any = {
      checkins: [],
      scans: [],
      risk_events: []
    };

    const itemIds: number[] = [];

    for (const item of queue) {
      const data = JSON.parse(item.data);
      itemIds.push(item.id);

      if (item.table_name === 'scans') {
        const scan = data.scan;
        syncPayload.scans.push({
          local_id: scan.localId,
          client_created_at: scan.timestamp,
          type: scan.level ? 'pallor' : 'fingertip_ppg',
          result: scan.level 
            ? { level: scan.level, confidence: scan.confidence, riskFlag: scan.riskFlag, summary: scan.summary }
            : { systolic: scan.systolic, diastolic: scan.diastolic, heartRate: scan.heartRate, riskFlag: scan.riskFlag, summary: scan.summary },
          gestational_week_at_scan: data.gestationalWeek
        });
      } else if (item.table_name === 'checkins') {
        const checkIn = data.checkIn;
        syncPayload.checkins.push({
          local_id: checkIn.localId,
          client_created_at: checkIn.timestamp,
          source: checkIn.type,
          symptoms: checkIn.symptoms || {},
          raw_transcript: checkIn.transcript,
          gestational_week_at_checkin: data.gestationalWeek
        });
      }
    }

    try {
      const response = await api.post('/sync', syncPayload);
      if (response.data.success) {
        // Clear successfully synced items from queue
        for (const id of itemIds) {
          await syncQueue.dequeue(id);
        }
        // Mark as synced in local DB (this is a bit simplified, usually you'd iterate)
        // But for now, we'll let the next pull/refresh handle local status
      }
      return response.data;
    } catch (error) {
      console.error('Failed to push sync:', error);
      throw error;
    }
  },

  /**
   * Pull updates from the server
   */
  async pullSync(lastSyncedAt?: string) {
    try {
      const response = await api.get('/sync/pull', {
        params: { last_synced_at: lastSyncedAt }
      });
      
      const { clinical_readings } = response.data;
      
      // Save clinical readings to local DB
      for (const r of clinical_readings) {
        await patientDb.saveClinicalReading({
          id: r.id,
          localId: r.local_id || r.id, // Fallback if no local_id
          patientId: r.patient_id,
          chwId: r.chw_id,
          bpSystolic: r.bp_systolic,
          bpDiastolic: r.bp_diastolic,
          weightKg: r.weight_kg,
          fundalHeightCm: r.fundal_height_cm,
          fetalHeartRate: r.fetal_heart_rate,
          proteinuria: r.proteinuria,
          notes: r.notes,
          timestamp: r.created_at,
          synced: true
        });
      }
      
      return response.data;
    } catch (error) {
      console.error('Failed to pull sync:', error);
      throw error;
    }
  },

  /**
   * Logic for individual saves (still save locally first)
   */
  async saveBPScan(patientId: string, scan: Omit<BPScanResult, 'localId' | 'synced'>, gestationalWeek?: number) {
    const localId = crypto.randomUUID();
    const fullScan: BPScanResult = { ...scan, localId, synced: false };
    await patientDb.saveBPScan(fullScan);
    await syncQueue.enqueue('CREATE', 'scans', localId, { patientId, scan: fullScan, gestationalWeek });
    
    // Try immediate sync
    try { await this.pushSync(); } catch (e) {}
    return fullScan;
  },

  async saveAnemiaScan(patientId: string, scan: Omit<AnemiaScanResult, 'localId' | 'synced'>, gestationalWeek?: number) {
    const localId = crypto.randomUUID();
    const fullScan: AnemiaScanResult = { ...scan, localId, synced: false };
    await patientDb.saveAnemiaScan(fullScan);
    await syncQueue.enqueue('CREATE', 'scans', localId, { patientId, scan: fullScan, gestationalWeek });
    
    try { await this.pushSync(); } catch (e) {}
    return fullScan;
  },

  async submitCheckIn(patientId: string, checkIn: Omit<CheckIn, 'localId' | 'synced'>, gestationalWeek?: number) {
    const localId = crypto.randomUUID();
    const fullCheckIn: CheckIn = { ...checkIn, localId, synced: false };
    await patientDb.saveCheckIn(fullCheckIn);
    await syncQueue.enqueue('CREATE', 'checkins', localId, { patientId, checkIn: fullCheckIn, gestationalWeek });
    
    try { await this.pushSync(); } catch (e) {}
    return fullCheckIn;
  }
};
