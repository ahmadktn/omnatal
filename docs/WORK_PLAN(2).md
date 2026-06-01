# 7-Day Hackathon Work Plan
## Omnatal — React Native (Expo) Build Schedule
**Duration:** 7 Days | **Platform:** React Native (Expo)

---

## Team Roles

| Role | Responsibilities |
|---|---|
| **FE** | React Native screens, navigation, UI components, SQLite, expo modules |
| **BE** | Node/Express API, PostgreSQL, auth, sync, alert service |
| **AI** | rPPG pipeline, TFLite pallor model, risk engine, LLM prompts |
| **INT** | AethexAI integration, AI chat, push notifications, expo-print |

> 3-person team: FE owns all screens + expo modules; BE owns backend + integrations; AI owns all AI/ML + LLM prompt engineering.

---

## Day 1 — Foundation & Environment
**Goal:** Everyone has a running environment. Auth works. Core project structure set.

| # | Task | Owner | Est. |
|---|---|---|---|
| 1.1 | Initialize Expo project (SDK 51), configure Expo Router, folder structure | FE | 1h |
| 1.2 | Role Select screen (Patient / CHW) with navigation routing | FE | 1h |
| 1.3 | Patient Onboarding screens: personal info, obstetric history, kin contact | FE | 3h |
| 1.4 | CHW Onboarding screen: name, phone, coverage area | FE | 1h |
| 1.5 | expo-sqlite setup: create all tables (profiles, checkins, scans, risk_events, clinical_readings) | FE | 2h |
| 1.6 | Initialize Node/Express backend, folder structure, env config | BE | 1h |
| 1.7 | PostgreSQL setup (local + Railway hosted), all table schemas, migrations | BE | 2h |
| 1.8 | JWT auth endpoints: register, login, refresh token | BE | 2h |
| 1.9 | expo-secure-store for JWT token storage on device | FE | 1h |
| 1.10 | **Test AethexAI API credentials** — confirm voice session initiation works | INT | 2h |
| 1.11 | **Test LLM API key** — confirm API call + structured response | INT | 1h |
| 1.12 | Download and test TFLite pallor model candidate in RN environment | AI | 3h |

**✅ Day 1 Checkpoint:** App launches, role selection works, onboarding saves to SQLite, backend auth live, all API keys confirmed.

---

## Day 2 — AethexAI Voice Check-in + AI Chat Fallback
**Goal:** Full check-in flow works — voice primary, AI chat fallback.

| # | Task | Owner | Est. |
|---|---|---|---|
| 2.1 | Design AethexAI English agent prompt: structured symptom questions | INT | 2h |
| 2.2 | Build Check-in screen: voice session initiate button, transcript display, loading states | FE | 2h |
| 2.3 | AethexAI SDK integration: start session, stream transcript, end session | INT | 2h |
| 2.4 | Parse AethexAI transcript → structured symptom object | INT/AI | 1h |
| 2.5 | Availability check: ping AethexAI on screen open → route to voice or chat | INT | 1h |
| 2.6 | AI Chat interface: message bubbles UI, text input, send button | FE | 2h |
| 2.7 | LLM chat prompt: same symptom questions conversationally, parse responses | AI | 2h |
| 2.8 | Save check-in to SQLite (source: voice\|chat, synced: false) | FE | 1h |
| 2.9 | Patient Home screen: risk status card (placeholder Green), last check-in summary | FE | 1h |

**✅ Day 2 Checkpoint:** Voice check-in via AethexAI works end-to-end. AI chat fallback activates when AethexAI unavailable. Both save to SQLite.

---

## Day 3 — Fingertip PPG Blood Pressure Module
**Goal:** Fingertip on front camera produces BP proxy in 20–30 seconds and flags preeclampsia risk.

| # | Task | Owner | Est. |
|---|---|---|---|
| 3.1 | Research and select fingertip PPG library for React Native (react-native-camera-kit or custom frame processor) | AI | 2h |
| 3.2 | expo-camera integration: front camera preview, per-frame pixel extraction | FE | 2h |
| 3.3 | Build animated finger placement illustration (Lottie animation: hand → fingertip on lens) | FE | 2h |
| 3.4 | Finger detection logic: detect lens coverage (avg brightness drop threshold) | AI | 1h |
| 3.5 | Build BP Scan screen: animation → finger detected → haptic confirm → 20–30s progress ring | FE | 2h |
| 3.6 | Extract PPG signal from fingertip (green + red channel analysis) | AI | 2h |
| 3.7 | Compute HR, HRV → map to BP proxy range + preeclampsia risk flag | AI | 1h |
| 3.8 | Handle edge cases: finger removed mid-scan (reset), weak signal ("Press firmer" prompt) | FE | 1h |
| 3.9 | Save scan result to SQLite. Result card: BP range + plain-language explanation | FE | 1h |

**✅ Day 3 Checkpoint:** Finger on camera → animation guides placement → 20–30s scan → BP proxy → risk flag → saved to SQLite.

---

## Day 4 — Conjunctival Pallor Module (Offline TFLite)
**Goal:** Rear camera eyelid photo → anemia estimation fully offline.

| # | Task | Owner | Est. |
|---|---|---|---|
| 4.1 | Integrate react-native-fast-tflite into Expo project | AI | 2h |
| 4.2 | Bundle TFLite pallor model into app assets | AI | 1h |
| 4.3 | Load model at app startup, confirm inference runs on-device | AI | 2h |
| 4.4 | Build Anemia Scan screen: guided eyelid instructions with illustrated diagram | FE | 2h |
| 4.5 | Rear camera capture (expo-camera), image preprocessing for model input | FE/AI | 2h |
| 4.6 | Run TFLite inference → Normal / Mild Anaemia / Severe Anaemia + confidence | AI | 2h |
| 4.7 | Save scan result to SQLite | FE | 1h |
| 4.8 | **Offline test:** Enable airplane mode. Run pallor scan. Confirm output. | ALL | 1h |

**✅ Day 4 Checkpoint:** Eyelid photo → anemia classification → works in airplane mode → saved to SQLite.

---

## Day 5 — Risk Engine + Emergency Alerts
**Goal:** All signals fuse into risk score. CHW gets notified. Emergency call works.

| # | Task | Owner | Est. |
|---|---|---|---|
| 5.1 | Rule-based offline risk scorer: weighted flags from symptoms + scans + obstetric history | AI | 2h |
| 5.2 | LLM risk prompt: system prompt with clinical context, structured input/output schema | AI | 2h |
| 5.3 | POST /api/risk endpoint: receives payload → LLM call → returns risk object | BE | 2h |
| 5.4 | Wire client: after each check-in/scan → rule scorer (always) + risk API (if online) | FE/INT | 2h |
| 5.5 | Save risk_event to SQLite, update home screen risk card | FE | 1h |
| 5.6 | expo-notifications setup: register device token, request permissions | INT | 1h |
| 5.7 | Alert Service backend: on Red Alert → Expo Push to CHW device token | BE | 2h |
| 5.8 | Emergency call button (persistent): `tel:` URI to registered kin number | FE | 1h |
| 5.9 | Risk Detail screen: explanation text, action card steps, emergency call button | FE | 1h |

**✅ Day 5 Checkpoint:** Risk engine fires after every check-in/scan. Red Alert sends push to CHW. Emergency call button works.

---

## Day 6 — CHW Dashboard + Health Card + Sync
**Goal:** CHW flow complete. Health Card exports offline. Sync works.

| # | Task | Owner | Est. |
|---|---|---|---|
| 6.1 | CHW Home: patient list with name, gestational week, color-coded risk status | FE | 2h |
| 6.2 | Patient Detail screen: risk timeline chart, check-in history, scan results | FE | 2h |
| 6.3 | Clinical Input screen: BP, weight, fundal height, fetal heart rate, notes form | FE | 2h |
| 6.4 | POST /api/clinical endpoint: save CHW reading, broadcast to patient sync | BE | 1h |
| 6.5 | CHW push notification: receive Red Alert, display patient name + risk summary | INT | 1h |
| 6.6 | One-tap call button on CHW patient detail (tel: URI to patient phone) | FE | 0.5h |
| 6.7 | Health Card PDF: expo-print layout with risk timeline, scan history, CHW readings | FE/INT | 3h |
| 6.8 | Test Health Card export in airplane mode | FE | 0.5h |
| 6.9 | Sync Manager: detect connectivity → batch unsynced SQLite records → POST /api/sync | FE/BE | 2h |

**✅ Day 6 Checkpoint:** CHW dashboard live with patient list and clinical input. Health Card exports offline. Sync pushes data to backend.

---

## Day 7 — Polish, Testing & Demo Prep
**Goal:** Flawless demo. All flows tested. Presentation ready.

| # | Task | Owner | Est. |
|---|---|---|---|
| 7.1 | **Full offline test:** Airplane mode → pallor scan → rule-based risk → emergency call → health card export | ALL | 2h |
| 7.2 | **Full online test:** Voice check-in → rPPG → LLM risk → Red Alert push → CHW dashboard | ALL | 2h |
| 7.3 | UI polish: consistent design system, loading states, error states, empty states | FE | 2h |
| 7.4 | Seed demo patient persona: 28-week, 2 prior pregnancies, 1 prior PPH, 2-week check-in history | AI | 1h |
| 7.5 | Expo EAS build: generate production APK for demo devices | BE | 1h |
| 7.6 | Deploy backend to Railway. Test production URLs end-to-end | BE | 1h |
| 7.7 | Write and rehearse demo script with exact presenter actions | ALL | 1h |

**✅ Day 7 Checkpoint:** Production APK on demo devices. Airplane mode test rehearsed. Demo script ready.

---

## Critical Path

```
Day 1: Foundation (auth + SQLite + API keys confirmed)
  └─► Day 2: Check-in (AethexAI + AI Chat)
  └─► Day 3: rPPG Scan
  └─► Day 4: Pallor Scan (Offline TFLite)
        └─► Day 5: Risk Engine (needs all signal sources)
              └─► Day 5: Alerts (push + emergency call)
                    └─► Day 6: CHW Dashboard
                    └─► Day 6: Health Card + Sync
                          └─► Day 7: Polish + Demo
```

---

## Risk Register

| Risk | Likelihood | Mitigation |
|---|---|---|
| rPPG accuracy issues in RN | Medium | Scope to HR/HRV trend; position as cardiovascular signal |
| TFLite pallor model not optimized for dark skin | Medium | Use color histogram fallback; state confidence clearly |
| AethexAI API down Day 1 | Low | AI chat fallback ready from Day 2 |
| Expo push notifications on demo device | Medium | Test on physical device Day 5; have backup screen recording |
| EAS build fails Day 7 | Low | Keep Expo Go fallback for demo |
| CHW flow scope creep | Medium | CHW MVP = 4 screens only; no extras until core is done |

---

## Definition of Done (MVP)

- [ ] Role selection routes correctly to Patient or CHW flow
- [ ] Patient onboarding saves profile to SQLite
- [ ] AethexAI voice check-in logs symptoms
- [ ] AI chat fallback activates when AethexAI unavailable
- [ ] Fingertip PPG scan produces BP proxy output in 20–30 seconds
- [ ] Conjunctival pallor scan works in airplane mode
- [ ] Risk engine outputs Green/Yellow/Red after every check-in/scan
- [ ] Red Alert sends push notification to CHW
- [ ] Emergency call button opens dialer with kin number
- [ ] CHW can view patient list and input clinical readings
- [ ] Health Card PDF exports offline
- [ ] Data syncs to backend when online
- [ ] Full offline demo rehearsed and confirmed working
- [ ] Production APK installed on demo devices
