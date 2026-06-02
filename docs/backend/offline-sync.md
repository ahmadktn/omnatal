# Offline Synchronization

The Omnatal system is designed for "Offline First" environments. The backend implements a robust synchronization strategy to handle data arriving from devices that may have been offline for extended periods.

## 🔄 The Sync Workflow

Sync is divided into two primary operations: **Push** (uploading local data to the server) and **Pull** (downloading remote updates to the device).

### 1. Data Push (Idempotency Strategy)
To prevent data duplication during retries (common on unstable networks), we use a `local_id` strategy:
- **Local Generation:** The mobile app generates a UUID for every record (Check-in, Scan, Risk Event) at the moment of creation.
- **Server Upsert:** When the backend receives a batch of records, it uses a `PostgreSQL ON CONFLICT DO NOTHING` statement based on the `local_id`.
- **Result:** If a sync request is interrupted and retried, the server will ignore records it has already successfully processed, ensuring data integrity.

### 2. Data Pull (Delta Updates)
The mobile app periodically "pulls" clinical data added by Community Health Workers (CHWs).
- **Last Synced Timestamp:** The app sends a `last_synced_at` parameter.
- **Server Filter:** The backend returns only records (`ClinicalReadings`) created *after* that timestamp.
- **Clock Sync:** The server returns its current time (`server_time`) to the client to use as the next sync anchor, mitigating issues with inconsistent device clocks.

## 📦 Sync Payload Structures

### Push Request
A batch payload containing multiple entity types:
```json
{
  "checkins": [...],
  "scans": [...],
  "risk_events": [...]
}
```

### Pull Response
Contains clinical readings and server metadata:
```json
{
  "clinical_readings": [...],
  "server_time": "2026-06-02T14:30:00Z"
}
```

## 🔐 Implementation Details

- **Atomic Transactions:** Each batch is processed within a single database transaction. If one part fails, the entire sync (for that batch) is rolled back to prevent partial states.
- **Soft Deletes:** We use a `deleted_at` column rather than hard-deleting records, ensuring a permanent audit trail of maternal health history.
- **Timestamps:** We track both `client_created_at` (when the event actually happened) and `created_at` (when it reached the server) to preserve the accurate clinical timeline.

## 📂 Key Files
- `backend/app/services/sync_service.py`: Core sync logic.
- `backend/app/routers/sync.py`: API endpoints.
- `backend/app/schemas/sync.py`: Pydantic models for sync payloads.
