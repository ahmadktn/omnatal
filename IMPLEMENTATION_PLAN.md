# Implementation Plan: Offline-First Persistence & Risk Processing (COMPLETE)

## 1. Infrastructure: Local UUID Generation
- **Status:** Done. Created `frontend/utils/local-id.ts`.

## 2. Backend: Voice Finalization Enhancement
- **Status:** Done. Updated `backend/app/routers/voice.py` to return parsed symptoms.

## 3. Voice Check-in: Persistence & Risk Integration
- **Status:** Done. Updated `voice-checkin.tsx` to save check-ins and risk events to SQLite.

## 4. BP & Anemia Scans: Persistence & Risk Integration
- **Status:** Done. Updated `bp-scan.tsx` and `anemia-scan.tsx` to save scan results and trigger offline risk evaluation.

## 5. Expanded Symptoms Support
- **Status:** Done. Backend schemas and scoring logic now support 9 danger signs. Frontend offline engine matched.

## 6. AI Logic Enhancement
- **Status:** Done. Refined the backend `SYSTEM_PROMPT` for Cencori to handle multi-signal reasoning. Updated frontend `evaluateRisk` to send the complete clinical context (scans + history + symptoms).

## 7. Real Data View
- **Status:** Done. Home screen and Daily History now fetch data directly from local SQLite history.

---

# Implementation Checklist

## [x] Infrastructure
- [x] Create `frontend/utils/local-id.ts` with `generateLocalId`.

## [x] Backend
- [x] Update `backend/app/routers/voice.py` to return symptoms.
- [x] Update `backend/app/schemas/risk.py` with expanded symptoms.
- [x] Update `backend/app/utils/risk_scorer.py` with 9 symptoms + hypertension.
- [x] Refine `backend/app/services/risk_service.py` AI prompt.

## [x] Voice Check-in (`voice-checkin.tsx`)
- [x] Update `voiceService.finalize` type definition.
- [x] Implement `saveCheckIn` call in `handleEndAndProceed`.
- [x] Implement `evaluateRisk` / `saveRiskStatus` flow with full context.
- [x] Update `usePatientStore` state.

## [x] BP Scan (`bp-scan.tsx`)
- [x] Replace `setRiskStatus` (mock-like) with `saveBPScan` and `saveRiskStatus`.
- [x] Ensure `evaluateOfflineRisk` uses real patient data from `useAuthStore`.
- [x] Update `usePatientStore` state.

## [x] Anemia Scan (`anemia-scan.tsx`)
- [x] Replace `setRiskStatus` with `saveAnemiaScan` and `saveRiskStatus`.
- [x] Ensure `evaluateOfflineRisk` uses real patient data.
- [x] Update `usePatientStore` state.

## [x] Validation
- [x] Verify "Check-in" appears in Timeline.
- [x] Verify "Scans" appear in Scan History.
- [x] Verify Home screen risk card updates after each action.
