import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase;

export const getDatabase = (): SQLite.SQLiteDatabase => {
  if (!db) {
    db = SQLite.openDatabaseSync('omnatal.db');
  }
  return db;
};

export const initializeDatabase = async (): Promise<void> => {
  const database = getDatabase();

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS patients (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      role TEXT NOT NULL,
      age INTEGER,
      weeks_pregnant INTEGER,
      previous_pregnancies INTEGER DEFAULT 0,
      previous_deliveries INTEGER DEFAULT 0,
      had_heavy_bleeding INTEGER DEFAULT 0,
      had_high_bp INTEGER DEFAULT 0,
      checkin_preference TEXT DEFAULT 'voice',
      chw_id TEXT,
      emergency_contact_name TEXT,
      emergency_contact_phone TEXT,
      emergency_contact_relationship TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS risk_events (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      level TEXT NOT NULL,
      summary TEXT,
      factors TEXT,
      action_card TEXT,
      trigger_sources TEXT,
      monitors TEXT,
      timestamp TEXT NOT NULL,
      last_updated TEXT,
      synced INTEGER DEFAULT 0,
      local_id TEXT UNIQUE,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS bp_scans (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      systolic INTEGER,
      diastolic INTEGER,
      heart_rate INTEGER,
      risk_flag TEXT,
      summary TEXT,
      confidence REAL,
      timestamp TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      local_id TEXT UNIQUE,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS anemia_scans (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      level TEXT,
      confidence REAL,
      risk_flag TEXT,
      summary TEXT,
      timestamp TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      local_id TEXT UNIQUE,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      source TEXT NOT NULL,
      summary TEXT,
      risk_level TEXT,
      transcript TEXT,
      timestamp TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      local_id TEXT UNIQUE,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS clinical_readings (
      id TEXT PRIMARY KEY,
      patient_id TEXT NOT NULL,
      chw_id TEXT NOT NULL,
      bp_systolic INTEGER,
      bp_diastolic INTEGER,
      weight_kg REAL,
      fundal_height_cm REAL,
      fetal_heart_rate INTEGER,
      proteinuria INTEGER DEFAULT 0,
      notes TEXT,
      timestamp TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      local_id TEXT UNIQUE,
      FOREIGN KEY (patient_id) REFERENCES patients(id)
    );

    CREATE TABLE IF NOT EXISTS sync_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      local_id TEXT UNIQUE NOT NULL,
      action TEXT NOT NULL,
      endpoint TEXT NOT NULL,
      payload TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      synced INTEGER DEFAULT 0,
      retry_count INTEGER DEFAULT 0,
      last_error TEXT
    );
  `);

  // Migration: Add monitors column to risk_events if missing
  try {
    await database.execAsync("ALTER TABLE risk_events ADD COLUMN monitors TEXT;");
  } catch (e) {
    // Column likely already exists
  }
};
