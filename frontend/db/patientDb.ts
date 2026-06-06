// db/patientDb.ts
import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME } from './schema';
import { Patient, BPScanResult, AnemiaScanResult, CheckIn, ClinicalReading } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

async function getDb() {
  if (Platform.OS === 'web') return null;
  try {
    if (!db) {
      db = await SQLite.openDatabaseAsync(DATABASE_NAME);
    }
    return db;
  } catch (e) {
    console.warn('SQLite not available:', e);
    return null;
  }
}

export const patientDb = {
  // --- Patient Operations ---
  async savePatient(patient: Patient) {
    const db = await getDb();
    if (!db) return;
    
    await db.runAsync(
      `INSERT OR REPLACE INTO users (id, phone, role, is_verified) VALUES (?, ?, ?, ?)`,
      [patient.id, patient.phoneNumber, patient.role, 1]
    );
    await db.runAsync(
      `INSERT OR REPLACE INTO patient_profiles (
        id, user_id, full_name, age, gestational_week, gravida, parity, 
        prior_pph, prior_preeclampsia, prior_gesta_htn, kin_name, kin_phone, 
        kin_relationship, checkin_preference, profile_photo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        patient.id,
        patient.id,
        patient.fullName,
        patient.age,
        patient.gestationalWeek,
        patient.gravida,
        patient.parity,
        patient.priorPph ? 1 : 0,
        patient.priorPreeclampsia ? 1 : 0,
        patient.priorGestaHtn ? 1 : 0,
        patient.kinName,
        patient.kinPhone,
        patient.kinRelationship,
        patient.checkInPreference,
        patient.profilePhoto || null
      ]
    );
  },

  async getPatient(id: string): Promise<Patient | null> {
    const db = await getDb();
    if (!db) return null;
    const row = await db.getFirstAsync<any>(
      `SELECT u.phone, p.* FROM users u JOIN patient_profiles p ON u.id = p.user_id WHERE p.id = ?`,
      [id]
    );

    if (!row) return null;

    return {
      id: row.id,
      fullName: row.full_name,
      phoneNumber: row.phone,
      role: 'patient',
      profilePhoto: row.profile_photo || undefined,
      age: row.age,
      gestationalWeek: row.gestational_week,
      gravida: row.gravida,
      parity: row.parity,
      priorPph: !!row.prior_pph,
      priorPreeclampsia: !!row.prior_preeclampsia,
      priorGestaHtn: !!row.prior_gesta_htn,
      kinName: row.kin_name,
      kinPhone: row.kin_phone,
      kinRelationship: row.kin_relationship,
      checkInPreference: row.checkin_preference as any
    } as Patient;
  },

  // --- Scan Operations ---
  async saveBPScan(scan: BPScanResult) {
    const db = await getDb();
    if (!db) return;
    const resultJson = JSON.stringify({
      systolic: scan.systolic,
      diastolic: scan.diastolic,
      heartRate: scan.heartRate,
      riskFlag: scan.riskFlag,
      summary: scan.summary
    });

    await db.runAsync(
      `INSERT OR REPLACE INTO scans (id, local_id, patient_id, type, result, risk_level, created_at, synced) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [scan.id || null, scan.localId, scan.patientId, 'fingertip_ppg', resultJson, scan.riskFlag, scan.timestamp, scan.synced ? 1 : 0]
    );
  },

  async saveAnemiaScan(scan: AnemiaScanResult) {
    const db = await getDb();
    if (!db) return;
    const resultJson = JSON.stringify({
      level: scan.level,
      confidence: scan.confidence,
      riskFlag: scan.riskFlag,
      summary: scan.summary
    });

    await db.runAsync(
      `INSERT OR REPLACE INTO scans (id, local_id, patient_id, type, result, risk_level, created_at, synced) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [scan.id || null, scan.localId, scan.patientId, 'pallor', resultJson, scan.riskFlag, scan.timestamp, scan.synced ? 1 : 0]
    );
  },

  async getScans(patientId: string, type?: 'fingertip_ppg' | 'pallor'): Promise<any[]> {
    const db = await getDb();
    if (!db) return [];
    let query = `SELECT * FROM scans WHERE patient_id = ?`;
    const params: any[] = [patientId];
    
    if (type) {
      query += ` AND type = ?`;
      params.push(type);
    }
    query += ` ORDER BY created_at DESC`;

    const results = await db.getAllAsync<any>(query, params);
    return results.map(r => {
      const result = JSON.parse(r.result);
      if (r.type === 'fingertip_ppg') {
        return {
          id: r.id,
          localId: r.local_id,
          patientId: r.patient_id,
          systolic: result.systolic,
          diastolic: result.diastolic,
          heartRate: result.heartRate,
          riskFlag: r.risk_level || result.riskFlag || 'green',
          summary: result.summary,
          timestamp: r.created_at,
          synced: !!r.synced
        } as BPScanResult;
      } else {
        return {
          id: r.id,
          localId: r.local_id,
          patientId: r.patient_id,
          level: result.level,
          confidence: result.confidence,
          riskFlag: r.risk_level || result.riskFlag || 'green',
          summary: result.summary,
          timestamp: r.created_at,
          synced: !!r.synced
        } as AnemiaScanResult;
      }
    });
  },

  // --- Check-in Operations ---
  async saveCheckIn(checkIn: CheckIn) {
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO checkins (id, local_id, patient_id, source, symptoms, summary, risk_level, raw_transcript, created_at, synced) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        checkIn.id || null, 
        checkIn.localId, 
        checkIn.patientId, 
        checkIn.type, 
        JSON.stringify(checkIn.symptoms || {}), 
        checkIn.summary || null,
        checkIn.riskLevel || 'green',
        checkIn.transcript || null, 
        checkIn.timestamp, 
        checkIn.synced ? 1 : 0
      ]
    );
  },

  async getCheckIns(patientId: string): Promise<CheckIn[]> {
    const db = await getDb();
    if (!db) return [];
    const results = await db.getAllAsync<any>(
      `SELECT * FROM checkins WHERE patient_id = ? ORDER BY created_at DESC`,
      [patientId]
    );
    return results.map(r => ({
      id: r.id,
      localId: r.local_id,
      patientId: r.patient_id,
      type: r.source as any,
      summary: r.summary || '', 
      riskLevel: r.risk_level || 'green', 
      transcript: r.raw_transcript,
      symptoms: JSON.parse(r.symptoms),
      timestamp: r.created_at,
      synced: !!r.synced
    }));
  },

  // --- Clinical Reading Operations ---
  async saveClinicalReading(reading: ClinicalReading) {
    const db = await getDb();
    if (!db) return;
    await db.runAsync(
      `INSERT OR REPLACE INTO clinical_readings (
        id, local_id, patient_id, chw_id, bp_systolic, bp_diastolic, 
        weight_kg, fundal_height_cm, fetal_heart_rate, proteinuria, notes, created_at, synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        reading.id || null,
        reading.localId,
        reading.patientId,
        reading.chwId,
        reading.bpSystolic,
        reading.bpDiastolic,
        reading.weightKg,
        reading.fundalHeightCm,
        reading.fetalHeartRate,
        reading.proteinuria || null,
        reading.notes,
        reading.timestamp,
        reading.synced ? 1 : 0
      ]
    );
  },

  async getClinicalReadings(patientId: string): Promise<ClinicalReading[]> {
    const db = await getDb();
    if (!db) return [];
    const results = await db.getAllAsync<any>(
      `SELECT * FROM clinical_readings WHERE patient_id = ? ORDER BY created_at DESC`,
      [patientId]
    );
    return results.map(r => ({
      id: r.id,
      localId: r.local_id,
      patientId: r.patient_id,
      chwId: r.chw_id,
      bpSystolic: r.bp_systolic,
      bpDiastolic: r.bp_diastolic,
      weightKg: r.weight_kg,
      fundalHeightCm: r.fundal_height_cm,
      fetalHeartRate: r.fetal_heart_rate,
      proteinuria: r.proteinuria as any,
      notes: r.notes,
      timestamp: r.created_at,
      synced: !!r.synced
    }));
  }
};
