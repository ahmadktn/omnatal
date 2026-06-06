// db/schema.ts
import * as SQLite from 'expo-sqlite';

export const DATABASE_NAME = 'omnatal.db';

/**
 * SQL for creating tables aligned with the backend PostgreSQL models.
 * Column names are snake_case to match backend exactly.
 */
export const CREATE_TABLES_SQL = [
  // Simplified users table for local cache
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL,
    role TEXT NOT NULL,
    is_verified INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`,

  `CREATE TABLE IF NOT EXISTS patient_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE,
    full_name TEXT NOT NULL,
    age INTEGER,
    gestational_week INTEGER NOT NULL,
    gravida INTEGER DEFAULT 0,
    parity INTEGER DEFAULT 0,
    prior_pph INTEGER DEFAULT 0,
    prior_preeclampsia INTEGER DEFAULT 0,
    prior_gesta_htn INTEGER DEFAULT 0,
    kin_name TEXT,
    kin_phone TEXT,
    kin_relationship TEXT,
    chw_id TEXT,
    checkin_preference TEXT DEFAULT 'voice',
    profile_photo TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`,

  `CREATE TABLE IF NOT EXISTS chw_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT UNIQUE,
    full_name TEXT NOT NULL,
    employee_id TEXT UNIQUE,
    coverage_area TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );`,

  `CREATE TABLE IF NOT EXISTS scans (
    id TEXT, -- Server ID
    local_id TEXT PRIMARY KEY, -- Client-side UUID
    patient_id TEXT NOT NULL,
    type TEXT NOT NULL, -- 'fingertip_ppg' | 'pallor'
    result TEXT NOT NULL, -- JSON string
    risk_level TEXT DEFAULT 'green',
    gestational_week_at_scan INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    synced INTEGER DEFAULT 0,
    FOREIGN KEY(patient_id) REFERENCES patient_profiles(id)
  );`,

  `CREATE TABLE IF NOT EXISTS checkins (
    id TEXT,
    local_id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    source TEXT NOT NULL, -- 'voice' | 'chat'
    symptoms TEXT NOT NULL, -- JSON string
    summary TEXT,
    risk_level TEXT DEFAULT 'green',
    raw_transcript TEXT,
    gestational_week_at_checkin INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    synced INTEGER DEFAULT 0,
    FOREIGN KEY(patient_id) REFERENCES patient_profiles(id)
  );`,

  `CREATE TABLE IF NOT EXISTS clinical_readings (
    id TEXT,
    local_id TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL,
    chw_id TEXT NOT NULL,
    bp_systolic INTEGER,
    bp_diastolic INTEGER,
    weight_kg REAL,
    fundal_height_cm REAL,
    fetal_heart_rate INTEGER,
    proteinuria TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    synced INTEGER DEFAULT 0,
    FOREIGN KEY(patient_id) REFERENCES patient_profiles(id)
  );`,

  `CREATE TABLE IF NOT EXISTS sync_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    action TEXT NOT NULL, -- 'CREATE', 'UPDATE', 'DELETE'
    table_name TEXT NOT NULL,
    record_id TEXT NOT NULL, -- Maps to local_id
    data TEXT NOT NULL, -- JSON string
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
  );`
];

export async function initDatabase() {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  
  await db.withTransactionAsync(async () => {
    for (const sql of CREATE_TABLES_SQL) {
      await db.execAsync(sql);
    }
  });

  return db;
}
