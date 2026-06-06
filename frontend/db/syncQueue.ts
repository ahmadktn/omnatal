// db/syncQueue.ts
import * as SQLite from 'expo-sqlite';
import { DATABASE_NAME } from './schema';

export interface QueueItem {
  id: number;
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  table_name: string;
  record_id: string;
  data: string;
  timestamp: string;
}

let db: SQLite.SQLiteDatabase | null = null;

async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  }
  return db;
}

export const syncQueue = {
  async enqueue(action: 'CREATE' | 'UPDATE' | 'DELETE', tableName: string, recordId: string, data: any) {
    const db = await getDb();
    await db.runAsync(
      `INSERT INTO sync_queue (action, table_name, record_id, data) VALUES (?, ?, ?, ?)`,
      [action, tableName, recordId, JSON.stringify(data)]
    );
  },

  async getQueue(): Promise<QueueItem[]> {
    const db = await getDb();
    const results = await db.getAllAsync<QueueItem>(
      `SELECT * FROM sync_queue ORDER BY timestamp ASC`
    );
    return results;
  },

  async dequeue(id: number) {
    const db = await getDb();
    await db.runAsync(`DELETE FROM sync_queue WHERE id = ?`, [id]);
  },

  async clearQueue() {
    const db = await getDb();
    await db.runAsync(`DELETE FROM sync_queue`);
  }
};
