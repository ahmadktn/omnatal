# Omnatal Frontend Fix Checklist

This checklist tracks the resolution of data persistence, sync, and display issues on mobile.

## 1. Data Pipeline & Sync
- [x] Increase Axios timeout in `api.ts` to 30s for Voice AI processing.
- [x] Fix broken `syncQueue` import in `patientService.ts` (import individual functions instead).
- [x] Refactor `patientService.ts` to ensure `pushSync` correctly maps all fields expected by `SyncPushRequest` (including `risk_events`).
- [x] Refactor `anemia-scan.tsx` to use `patientService.saveAnemiaScan()` (currently bypassing sync).
- [x] Refactor `bp-scan.tsx` to use `patientService.saveBPScan()` (currently bypassing sync).
- [x] Refactor `voice-checkin.tsx` to use `patientService.submitCheckIn()` (currently bypassing sync).
- [x] Fix property mapping in `omnatalAiEngine.ts` and `patientDb.ts` to ensure `action_card` (snake_case) is consistently used.

## 2. UI Persistence & Display
- [x] Fix ReferenceError in `risk-detail.tsx` (undefined `timelineEvents`).
- [x] Fix ReferenceError in `health-card.tsx` (undefined `latestBP`, `latestAnemia`, `latestCheckIn`).
- [x] Ensure `patientStore` (Zustand) is updated immediately after every scan/check-in to trigger UI refreshes.
- [x] Fix `getLatestRisk` and `getRiskHistory` in `riskService.ts` to correctly populate the local cache after a successful API fetch.

## 3. Backend Alignment
- [x] Verify `symptoms` object keys match backend `SymptomsInput` (e.g., `reduced_fetal_movement`).
- [x] Ensure `local_id` is always a valid UUID (backend strict validation).
- [x] Verify `SyncPushRequest` structure matches `backend/app/schemas/sync.py`.

## 4. Validation
- [x] Verify scans save to local SQLite.
- [x] Verify scans appear in the `sync_queue` table.
- [x] Verify "Home" and "Timeline" screens update without manual refresh after a scan.
- [x] Verify Voice AI check-in parses symptoms and saves correctly without timing out.
