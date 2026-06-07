import { getDatabase } from './schema';
import {
  Patient,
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
        action_card, trigger_sources, monitors, timestamp, 
        last_updated, synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        data.id ?? localId,        // ← safe fallback: never undefined
        patientId,
        data.level,
        data.summary,
        JSON.stringify(data.factors),
        JSON.stringify(data.action_card),
        JSON.stringify(data.trigger_sources),
        JSON.stringify((data as any).monitors || {}),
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
): Promise<any | null> => {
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
      action_card: JSON.parse(row.action_card || '{}'),
      trigger_sources: JSON.parse(row.trigger_sources || '[]'),
      monitors: JSON.parse(row.monitors || '{}'),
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
): Promise<any[]> => {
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
      action_card: JSON.parse(row.action_card || '{}'),
      trigger_sources: JSON.parse(row.trigger_sources || '[]'),
      monitors: JSON.parse(row.monitors || '{}'),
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
    const localId = data.localId || `bp_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO bp_scans
       (id, patient_id, systolic, diastolic, 
        heart_rate, risk_flag, summary, 
        timestamp, synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id ?? localId,
        patientId ?? null,
        data.systolic ?? null,
        data.diastolic ?? null,
        data.heartRate ?? null,
        data.riskFlag ?? null,
        data.summary ?? null,
        data.timestamp ?? null,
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
    const localId = data.localId || `anemia_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO anemia_scans
       (id, patient_id, level, confidence,
        risk_flag, summary, timestamp, 
        synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id ?? localId,
        patientId ?? null,
        data.level ?? null,
        data.confidence ?? null,
        data.riskFlag ?? null,
        data.summary ?? null,
        data.timestamp ?? null,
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
    const localId = data.localId || `checkin_${Date.now()}`;
    await db.runAsync(
      `INSERT OR REPLACE INTO checkins
       (id, patient_id, source, summary,
        risk_level, transcript, timestamp,
        synced, local_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id ?? localId,
        patientId ?? null,
        data.type ?? null,
        data.summary ?? null,
        data.riskLevel ?? null,
        data.transcript ?? null,
        data.timestamp ?? null,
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
        data.id ?? localId,
        data.patientId ?? null,
        data.chwId ?? null,
        data.bpSystolic ?? null,
        data.bpDiastolic ?? null,
        data.weightKg ?? null,
        data.fundalHeightCm ?? null,
        data.fetalHeartRate ?? null,
        data.notes ?? null,
        data.timestamp ?? null,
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

// ── Patients ──────────────────────────────────────

export const savePatient = async (patient: Patient): Promise<void> => {
  try {
    const db = getDatabase();
    await db.runAsync(
      `INSERT OR REPLACE INTO patients 
       (id, full_name, phone_number, role, age, weeks_pregnant, 
        previous_pregnancies, previous_deliveries, had_heavy_bleeding, 
        had_high_bp, checkin_preference, chw_id, emergency_contact_name, 
        emergency_contact_phone, emergency_contact_relationship, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`,
      [
        patient.id,
        patient.fullName,
        patient.phoneNumber,
        patient.role,
        patient.age,
        patient.gestationalWeek,
        patient.gravida,
        patient.parity,
        patient.priorPph ? 1 : 0,
        patient.priorPreeclampsia ? 1 : 0,
        patient.checkInPreference,
        patient.chw_id || null,
        patient.kinName,
        patient.kinPhone,
        patient.kinRelationship,
      ]
    );
  } catch (error) {
    console.error('savePatient error:', error);
  }
};

export const getPatient = async (id: string): Promise<Patient | null> => {
  try {
    const db = getDatabase();
    const row = await db.getFirstAsync<any>(
      'SELECT * FROM patients WHERE id = ?',
      [id]
    );
    if (!row) return null;
    return {
      id: row.id,
      fullName: row.full_name,
      phoneNumber: row.phone_number,
      role: row.role as any,
      age: row.age,
      gestationalWeek: row.weeks_pregnant,
      gravida: row.previous_pregnancies,
      parity: row.previous_deliveries,
      priorPph: row.had_heavy_bleeding === 1,
      priorPreeclampsia: row.had_high_bp === 1,
      priorGestaHtn: row.had_high_bp === 1, // Mapping both to high bp for now
      kinName: row.emergency_contact_name,
      kinPhone: row.emergency_contact_phone,
      kinRelationship: row.emergency_contact_relationship,
      checkInPreference: row.checkin_preference as any,
    };
  } catch (error) {
    console.error('getPatient error:', error);
    return null;
  }
};

