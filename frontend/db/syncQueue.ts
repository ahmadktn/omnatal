import { getDatabase } from './schema';
import { APISyncPayload, APISyncResponse } from '@/types';

// ── Add to queue ──────────────────────────────────

export const addToQueue = async (
  action: string,
  endpoint: string,
  payload: Record<string, any>
): Promise<string> => {
  const db = getDatabase();
  const localId = `${action}_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 7)}`;
  const timestamp = new Date().toISOString();

  try {
    await db.runAsync(
      `INSERT OR IGNORE INTO sync_queue
       (local_id, action, endpoint, payload, 
        timestamp, synced, retry_count)
       VALUES (?, ?, ?, ?, ?, 0, 0)`,
      [
        localId,
        action,
        endpoint,
        JSON.stringify(payload),
        timestamp,
      ]
    );
  } catch (error) {
    console.error('addToQueue error:', error);
  }

  return localId;
};

// ── Get pending queue ─────────────────────────────

export const getQueue = async (): Promise<
  APISyncPayload[]
> => {
  try {
    const db = getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM sync_queue 
       WHERE synced = 0 
       AND retry_count < 5
       ORDER BY timestamp ASC`
    );
    return rows.map(row => ({
      local_id: row.local_id,
      action: row.action,
      endpoint: row.endpoint,
      payload: JSON.parse(row.payload),
      timestamp: row.timestamp,
    }));
  } catch (error) {
    console.error('getQueue error:', error);
    return [];
  }
};

// ── Mark as synced ────────────────────────────────

export const markAsSynced = async (
  localId: string
): Promise<void> => {
  try {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE sync_queue 
       SET synced = 1 
       WHERE local_id = ?`,
      [localId]
    );
  } catch (error) {
    console.error('markAsSynced error:', error);
  }
};

// ── Mark as failed (increment retry) ─────────────

export const markAsFailed = async (
  localId: string,
  errorMessage: string
): Promise<void> => {
  try {
    const db = getDatabase();
    await db.runAsync(
      `UPDATE sync_queue 
       SET retry_count = retry_count + 1,
           last_error = ?
       WHERE local_id = ?`,
      [errorMessage, localId]
    );
  } catch (error) {
    console.error('markAsFailed error:', error);
  }
};

// ── Clear synced items ────────────────────────────

export const clearSynced = async (): Promise<void> => {
  try {
    const db = getDatabase();
    await db.runAsync(
      `DELETE FROM sync_queue WHERE synced = 1`
    );
  } catch (error) {
    console.error('clearSynced error:', error);
  }
};

// ── Process queue ─────────────────────────────────
// Calls the backend /api/v1/sync endpoint
// Uses local_id for idempotency as backend expects

export const processQueue = async (
  baseURL: string,
  token: string
): Promise<{ synced: number; failed: number }> => {
  const queue = await getQueue();

  if (queue.length === 0) {
    return { synced: 0, failed: 0 };
  }

  let syncedCount = 0;
  let failedCount = 0;

  try {
    const response = await fetch(
      `${baseURL}/sync/push`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ queue }),
      }
    );

    if (!response.ok) {
      throw new Error(`Sync failed: ${response.status}`);
    }

    const result: APISyncResponse = await response.json();

    // Mark successful items
    for (const item of result.synced) {
      await markAsSynced(item.local_id);
      syncedCount++;
    }

    // Mark failed items
    for (const item of result.failed) {
      await markAsFailed(
        item.local_id,
        'Server rejected this item'
      );
      failedCount++;
    }

    // Clean up old synced records
    await clearSynced();

  } catch (error: any) {
    // If the whole request failed, increment 
    // retry count for all items in this batch
    for (const item of queue) {
      await markAsFailed(
        item.local_id,
        error?.message ?? 'Network error'
      );
      failedCount++;
    }
  }

  return { synced: syncedCount, failed: failedCount };
};
