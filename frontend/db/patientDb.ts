import { getDatabase } from './schema';
import {
  RiskStatus,
  BPScanResult,
  AnemiaScanResult,
  CheckIn,
  ClinicalReading,
  APIRiskEvent,
  mapAPIRiskToRiskStatus,
} from '@/types';

// ── Risk Status ───────────────────────────────────

export const saveRiskStatus = async (
  patientId: string,
  data: APIRiskEvent
): Promise<void> => {
  try {
    const db = getDatabase();
    const localId = `risk_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO risk_events 
       (id, patient_id, level, summary, factors, 
        action_card, trigger_sources, timestamp, 
        last_updated, synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        data.id,
        patientId,
        data.level,
        data.summary,
        JSON.stringify(data.factors),
        data.action_card,
        JSON.stringify(data.trigger_sources),
        data.timestamp,
        data.last_updated,
        localId,
      ]
    );
  } catch (error) {
    console.error('saveRiskStatus error:', error);
  }
};

export const getCachedRiskStatus = async (
  patientId: string
): Promise<RiskStatus | null> => {
  try {
    const db = getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT * FROM risk_events 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC 
       LIMIT 1`,
      [patientId]
    );
    if (!row) return null;
    return {
      level: row.level,
      summary: row.summary,
      factors: JSON.parse(row.factors || '[]'),
      timestamp: row.timestamp,
      lastUpdated: row.last_updated,
    };
  } catch (error) {
    console.error('getCachedRiskStatus error:', error);
    return null;
  }
};

export const getRiskHistory = async (
  patientId: string,
  limit = 10
): Promise<RiskStatus[]> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM risk_events 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ?`,
      [patientId, limit]
    );
    return rows.map(row => ({
      level: row.level,
      summary: row.summary,
      factors: JSON.parse(row.factors || '[]'),
      timestamp: row.timestamp,
      lastUpdated: row.last_updated,
    }));
  } catch (error) {
    console.error('getRiskHistory error:', error);
    return [];
  }
};

// ── BP Scans ──────────────────────────────────────

export const saveBPScan = async (
  patientId: string,
  data: BPScanResult
): Promise<void> => {
  try {
    const db = getDatabase();
    const localId = `bp_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO bp_scans
       (id, patient_id, systolic, diastolic, 
        heart_rate, risk_flag, summary, 
        timestamp, synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        patientId,
        data.systolic,
        data.diastolic,
        data.heartRate,
        data.riskFlag,
        data.summary,
        data.timestamp,
        data.synced ? 1 : 0,
        localId,
      ]
    );
  } catch (error) {
    console.error('saveBPScan error:', error);
  }
};

export const getBPHistory = async (
  patientId: string,
  limit = 20
): Promise<BPScanResult[]> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM bp_scans 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ?`,
      [patientId, limit]
    );
    return rows.map(row => ({
      id: row.id,
      systolic: row.systolic,
      diastolic: row.diastolic,
      heartRate: row.heart_rate,
      riskFlag: row.risk_flag,
      summary: row.summary,
      timestamp: row.timestamp,
      synced: row.synced === 1,
    }));
  } catch (error) {
    console.error('getBPHistory error:', error);
    return [];
  }
};

// ── Anemia Scans ──────────────────────────────────

export const saveAnemiaScan = async (
  patientId: string,
  data: AnemiaScanResult
): Promise<void> => {
  try {
    const db = getDatabase();
    const localId = `anemia_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO anemia_scans
       (id, patient_id, level, confidence,
        risk_flag, summary, timestamp, 
        synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        patientId,
        data.level,
        data.confidence,
        data.riskFlag,
        data.summary,
        data.timestamp,
        data.synced ? 1 : 0,
        localId,
      ]
    );
  } catch (error) {
    console.error('saveAnemiaScan error:', error);
  }
};

export const getAnemiaHistory = async (
  patientId: string,
  limit = 20
): Promise<AnemiaScanResult[]> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM anemia_scans 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ?`,
      [patientId, limit]
    );
    return rows.map(row => ({
      id: row.id,
      level: row.level,
      confidence: row.confidence,
      riskFlag: row.risk_flag,
      summary: row.summary,
      timestamp: row.timestamp,
      synced: row.synced === 1,
    }));
  } catch (error) {
    console.error('getAnemiaHistory error:', error);
    return [];
  }
};

// ── Check-ins ─────────────────────────────────────

export const saveCheckIn = async (
  patientId: string,
  data: CheckIn
): Promise<void> => {
  try {
    const db = getDatabase();
    const localId = `checkin_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO checkins
       (id, patient_id, source, summary,
        risk_level, transcript, timestamp,
        synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        patientId,
        data.type,
        data.summary,
        data.riskLevel,
        data.transcript ?? null,
        data.timestamp,
        data.synced ? 1 : 0,
        localId,
      ]
    );
  } catch (error) {
    console.error('saveCheckIn error:', error);
  }
};

export const getCheckIns = async (
  patientId: string,
  limit = 20
): Promise<CheckIn[]> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM checkins 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC 
       LIMIT ?`,
      [patientId, limit]
    );
    return rows.map(row => ({
      id: row.id,
      type: row.source,
      summary: row.summary,
      riskLevel: row.risk_level,
      transcript: row.transcript,
      timestamp: row.timestamp,
      synced: row.synced === 1,
    }));
  } catch (error) {
    console.error('getCheckIns error:', error);
    return [];
  }
};

// ── Clinical Readings ─────────────────────────────

export const saveClinicalReading = async (
  data: ClinicalReading
): Promise<void> => {
  try {
    const db = getDatabase();
    const localId = `clinical_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO clinical_readings
       (id, patient_id, chw_id, bp_systolic,
        bp_diastolic, weight_kg, fundal_height_cm,
        fetal_heart_rate, notes, timestamp,
        synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id,
        data.patientId,
        data.chwId,
        data.bpSystolic,
        data.bpDiastolic,
        data.weightKg,
        data.fundalHeightCm,
        data.fetalHeartRate,
        data.notes,
        data.timestamp,
        data.synced ? 1 : 0,
        localId,
      ]
    );
  } catch (error) {
    console.error('saveClinicalReading error:', error);
  }
};

export const getClinicalReadings = async (
  patientId: string
): Promise<ClinicalReading[]> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM clinical_readings 
       WHERE patient_id = ? 
       ORDER BY timestamp DESC`,
      [patientId]
    );
    return rows.map(row => ({
      id: row.id,
      patientId: row.patient_id,
      chwId: row.chw_id,
      bpSystolic: row.bp_systolic,
      bpDiastolic: row.bp_diastolic,
      weightKg: row.weight_kg,
      fundalHeightCm: row.fundal_height_cm,
      fetalHeartRate: row.fetal_heart_rate,
      notes: row.notes,
      timestamp: row.timestamp,
      synced: row.synced === 1,
    }));
  } catch (error) {
    console.error('getClinicalReadings error:', error);
    return [];
  }
};
