import api from './api';
import * as patientDb from '../db/patientDb';
import { addToQueue, getQueue, markAsSynced } from '../db/syncQueue';
import { Patient, BPScanResult, AnemiaScanResult, CheckIn, ClinicalReading, TimelineEvent } from '../types';
import { usePatientStore } from '../store/patientStore';
import { generateLocalId } from '@/utils/local-id';

export const patientService = {
  /**
   * Load data from local DB into the store
   */
  async loadLocalData(patientId: string) {
    const store = usePatientStore.getState();
    
    // 1. Load BP Scans
    const bpScans = await patientDb.getBPHistory(patientId);
    store.bpHistory = bpScans;

    // 2. Load Anemia Scans
    const anemiaScans = await patientDb.getAnemiaHistory(patientId);
    store.anemiaHistory = anemiaScans;

    // 3. Load Check-ins
    const checkins = await patientDb.getCheckIns(patientId);
    store.checkIns = checkins;

    // 4. Construct Timeline
    const timeline: TimelineEvent[] = [];
    
    bpScans.forEach(s => timeline.push({
      id: s.localId,
      type: 'bp_scan',
      title: 'Blood Pressure Scan',
      summary: `${s.systolic}/${s.diastolic} mmHg`,
      riskLevel: s.riskFlag,
      timestamp: s.timestamp
    }));

    anemiaScans.forEach(s => timeline.push({
      id: s.localId,
      type: 'anemia_scan',
      title: 'Anemia Scan',
      summary: `Result: ${s.level.toUpperCase()}`,
      riskLevel: s.riskFlag,
      timestamp: s.timestamp
    }));

    checkins.forEach(c => timeline.push({
      id: c.localId,
      type: 'checkin',
      title: `${c.type.toUpperCase()} Check-in`,
      summary: c.summary || 'Daily check-in completed',
      riskLevel: c.riskLevel,
      timestamp: c.timestamp
    }));

    // Add clinical readings to timeline too
    const readings = await patientDb.getClinicalReadings(patientId);
    readings.forEach(r => timeline.push({
      id: r.localId,
      type: 'clinical',
      title: 'Clinical Reading',
      summary: `BP: ${r.bpSystolic}/${r.bpDiastolic} · Weight: ${r.weightKg}kg`,
      riskLevel: 'green',
      timestamp: r.timestamp
    }));

    timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    store.setTimelineEvents(timeline);
    
    // Trigger store update
    usePatientStore.setState({ ...store });
  },
  /**
   * Get patient profile
   */
  async getProfile(id: string): Promise<Patient | null> {
    try {
      const response = await api.get('/patient/profile');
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
    const queue = await getQueue();
    if (queue.length === 0) return;

    const syncPayload: any = {
      checkins: [],
      scans: [],
      risk_events: [],
      clinical_readings: []
    };

    const syncedLocalIds: string[] = [];

    for (const item of queue) {
      const data = item.payload;
      let processed = false;

      // The endpoint logic should match what was put in addToQueue
      if (item.endpoint === 'scans') {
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
        processed = true;
      } else if (item.endpoint === 'checkins') {
        const checkIn = data.checkIn;
        syncPayload.checkins.push({
          local_id: checkIn.localId,
          client_created_at: checkIn.timestamp,
          source: checkIn.type,
          symptoms: checkIn.symptoms || {},
          raw_transcript: checkIn.transcript,
          gestational_week_at_checkin: data.gestationalWeek
        });
        processed = true;
      } else if (item.endpoint === 'clinical_readings') {
        syncPayload.clinical_readings.push({
          local_id: data.localId,
          patient_id: data.patientId,
          bp_systolic: data.bpSystolic,
          bp_diastolic: data.bpDiastolic,
          weight_kg: data.weightKg,
          fundal_height_cm: data.fundalHeightCm,
          fetal_heart_rate: data.fetalHeartRate,
          proteinuria: data.proteinuria,
          notes: data.notes,
          client_created_at: data.timestamp
        });
        processed = true;
      }

      if (processed) {
        syncedLocalIds.push(item.local_id);
      }
    }

    try {
      const response = await api.post('/sync', syncPayload);
      if (response.data.success) {
        // Clear successfully synced items from queue
        for (const localId of syncedLocalIds) {
          await markAsSynced(localId);
        }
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
      const user = useAuthStore.getState().user;
      if (!user) return null;

      const response = await api.get('/sync/pull', {
        params: { last_synced_at: lastSyncedAt }
      });

      const { clinical_readings, scans, checkins, latest_risk_level } = response.data;

      // 1. Save clinical readings
      for (const r of clinical_readings) {
        await patientDb.saveClinicalReading({
          id: r.id,
          localId: r.local_id || r.id,
          patientId: r.patient_id || user.id,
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

      // 2. Save scans
      for (const s of scans) {
        const res = s.result;
        if (s.type === 'fingertip_ppg') {
          await patientDb.saveBPScan(user.id, {
            localId: s.local_id,
            patientId: user.id,
            systolic: res.systolic,
            diastolic: res.diastolic,
            heartRate: res.heartRate || res.heart_rate || 72,
            riskFlag: res.riskFlag || res.risk_flag || 'green',
            summary: res.summary || 'Normal Signal',
            timestamp: s.client_created_at,
            synced: true
          });
        } else {
          await patientDb.saveAnemiaScan(user.id, {
            localId: s.local_id,
            patientId: user.id,
            level: res.level || 'normal',
            confidence: res.confidence || 0.85,
            riskFlag: res.riskFlag || res.risk_flag || 'green',
            summary: res.summary || 'Normal Colour',
            timestamp: s.client_created_at,
            synced: true
          });
        }
      }

      // 3. Save checkins
      for (const c of checkins) {
        await patientDb.saveCheckIn(user.id, {
          localId: c.local_id,
          patientId: user.id,
          type: c.source,
          summary: c.summary || 'Daily check-in completed',
          riskLevel: c.risk_level || c.riskLevel || 'green',
          transcript: c.raw_transcript,
          symptoms: c.symptoms || {},
          timestamp: c.client_created_at,
          synced: true
        });
      }

      // 3.5. Sync risk history from server to local DB
      try {
        const riskHistResponse = await api.get('/risk/history');
        const serverHistory = riskHistResponse.data;
        if (Array.isArray(serverHistory)) {
          for (const re of serverHistory) {
            await patientDb.saveRiskStatus(user.id, {
              id: re.id,
              level: re.level,
              summary: re.explanation,
              factors: re.trigger_sources || [],
              action_card: re.action_card,
              timestamp: re.created_at,
              last_updated: re.created_at,
              monitors: re.monitors,
              synced: true
            } as any);
          }
        }
      } catch (err) {
        console.warn('Failed to pull risk history:', err);
      }

      // 4. Update latest risk status
      if (latest_risk_level) {
        const cached = await patientDb.getCachedRiskStatus(user.id);
        usePatientStore.getState().setRiskStatus({
          level: (cached?.level || latest_risk_level) as any,
          summary: cached?.summary || (latest_risk_level === 'red' ? 'CRITICAL: Follow up immediately.' : latest_risk_level === 'yellow' ? 'WATCH: Monitor signs closely.' : 'LOW RISK: Routine monitoring.'),
          factors: cached?.factors || [],
          timestamp: cached?.timestamp || new Date().toISOString(),
          lastUpdated: cached?.lastUpdated || 'Just now',
          monitors: cached?.monitors
        });
      }

      // 5. Reload all local data into store for UI
      await this.loadLocalData(user.id);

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
    const localId = generateLocalId();
    const fullScan: BPScanResult = { ...scan, localId, synced: false };
    await patientDb.saveBPScan(patientId, fullScan);
    await addToQueue('CREATE', 'scans', { patientId, scan: fullScan, gestationalWeek });
    await this.loadLocalData(patientId);
    
    // Try immediate sync
    try { await this.pushSync(); } catch (e) {}
    return fullScan;
  },

  async saveAnemiaScan(patientId: string, scan: Omit<AnemiaScanResult, 'localId' | 'synced'>, gestationalWeek?: number) {
    const localId = generateLocalId();
    const fullScan: AnemiaScanResult = { ...scan, localId, synced: false };
    await patientDb.saveAnemiaScan(patientId, fullScan);
    await addToQueue('CREATE', 'scans', { patientId, scan: fullScan, gestationalWeek });
    await this.loadLocalData(patientId);
    
    try { await this.pushSync(); } catch (e) {}
    return fullScan;
  },

  async submitCheckIn(patientId: string, checkIn: Omit<CheckIn, 'localId' | 'synced'>, gestationalWeek?: number) {
    const localId = generateLocalId();
    const fullCheckIn: CheckIn = { ...checkIn, localId, synced: false };
    await patientDb.saveCheckIn(patientId, fullCheckIn);
    await addToQueue('CREATE', 'checkins', { patientId, checkIn: fullCheckIn, gestationalWeek });
    await this.loadLocalData(patientId);
    
    try { await this.pushSync(); } catch (e) {}
    return fullCheckIn;
  }
};
