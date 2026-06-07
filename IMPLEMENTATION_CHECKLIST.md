# Implementation Tasks: Offline-First Persistence Fixes

## Problem Statement
Voice check-ins and scans (BP/Anemia) are currently not persisting their results to the local SQLite database, causing "nothing to happen" after completion from a data perspective.

## Tasks

- [ ] **Infrastructure**
    - [ ] Create `frontend/utils/local-id.ts` for UUID generation.

- [ ] **Voice Check-in Fixes**
    - [ ] Update `frontend/app/(patient)/screens/voice-checkin.tsx`.
    - [ ] Extract data from `voiceService.finalize` or mock it if unavailable.
    - [ ] Call `saveCheckIn` to persist the session.
    - [ ] Call `saveRiskStatus` to update the patient's local risk history.

- [ ] **BP Scan Fixes**
    - [ ] Update `frontend/app/(patient)/screens/bp-scan.tsx`.
    - [ ] Call `saveBPScan` with the calculated vitals and ppgStatus.
    - [ ] Call `saveRiskStatus` with the results from `evaluateOfflineRisk`.

- [ ] **Anemia Scan Fixes**
    - [ ] Update `frontend/app/(patient)/screens/anemia-scan.tsx`.
    - [ ] Call `saveAnemiaScan` with the calculated pallor results.
    - [ ] Call `saveRiskStatus` with the results from `evaluateOfflineRisk`.

- [ ] **Verification**
    - [ ] Confirm scans and check-ins appear in the respective history/home screens.
    - [ ] Confirm risk score updates correctly across the app.
