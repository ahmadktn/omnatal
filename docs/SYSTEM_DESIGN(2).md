# System Design Document
## Omnatal — AI-Powered Maternal Early Detection & Complication Prevention
**Version:** 2.0 | **Platform:** React Native (Expo)

---

## 1. System Overview

Omnatal is an **offline-capable React Native (Expo) mobile app** with two role-based flows — Patient and CHW — built on three subsystems:

1. **Voice/Chat Intelligence Layer** — AethexAI English voice agent (primary) + LLM AI chat (fallback)
2. **Biomarker Scanning Layer** — rPPG via front camera (BP/preeclampsia) + TFLite conjunctival pallor on-device (anemia/PPH)
3. **Risk Intelligence Layer** — LLM + rule-based engine fusing all signals into a longitudinal risk profile

---

## 2. System Components

### 2.1 Mobile App (React Native / Expo)

| Component | Responsibility |
|---|---|
| **Role Router** | Directs to Patient or CHW flow on login |
| **expo-camera** | Front/rear camera access for rPPG and pallor scans |
| **Fingertip PPG Engine** | Signal extraction from fingertip on front camera for BP estimation |
| **TFLite Module** | On-device pallor model inference (react-native-fast-tflite) |
| **AethexAI Voice Module** | Voice check-in session in English |
| **AI Chat Module** | LLM-powered text chat fallback for symptom collection |
| **Risk Engine (local)** | Rule-based offline risk scorer |
| **expo-sqlite** | Local structured storage for all app data |
| **Sync Manager** | Detects connectivity, pushes SQLite data to backend |
| **expo-notifications** | Receives push notifications (CHW Red Alerts) |
| **expo-print** | Client-side PDF Health Card generation |
| **Emergency Call** | `tel:` URI one-tap call to registered kin |

### 2.2 Backend (Node/Express)

| Component | Responsibility |
|---|---|
| **Auth Service** | JWT registration, login, token refresh |
| **Profile Service** | Patient and CHW profiles |
| **Sync Service** | Accepts batched SQLite payloads from app |
| **Risk API** | Forwards signal payload to LLM → returns risk object |
| **Alert Service** | Triggers Expo Push Notification to CHW on Red Alert |
| **CHW Clinical API** | Stores and serves CHW-inputted clinical readings |
| **PostgreSQL** | Persistent storage |

### 2.3 External Services

| Service | Role |
|---|---|
| **AethexAI** | English voice agent for patient check-ins |
| **LLM API (Claude/OpenAI)** | Risk reasoning + AI chat symptom collection |
| **Expo Push Service** | Free push notifications to CHW devices |

---

## 3. Data Architecture

### 3.1 SQLite Schema (On-Device)

```
DB: maternalai.db

TABLE profiles
  id, role (patient|chw), name, phone, gestational_week,
  gravida, parity, prior_pph, prior_preeclampsia,
  kin_name, kin_phone, chw_id, created_at, synced

TABLE checkins
  id, patient_id, timestamp, source (voice|chat),
  symptoms_json, raw_transcript, synced

TABLE scans
  id, patient_id, timestamp, type (rppg|pallor),
  result_json, confidence, synced

TABLE risk_events
  id, patient_id, timestamp, level (green|yellow|red),
  explanation, action_card, trigger_sources_json, synced

TABLE clinical_readings
  id, patient_id, chw_id, timestamp,
  bp_systolic, bp_diastolic, weight, fundal_height,
  fetal_heart_rate, notes, synced
```

### 3.2 Backend Schema (PostgreSQL)

```sql
users              — id, phone, hashed_pw, role, created_at
patient_profiles   — id, user_id, obstetric_history (jsonb), kin_phone, chw_id
chw_profiles       — id, user_id, coverage_area, assigned_patients[]
checkins           — id, patient_id, timestamp, source, symptoms (jsonb)
scans              — id, patient_id, timestamp, type, result (jsonb), confidence
risk_events        — id, patient_id, timestamp, level, explanation, action_card
clinical_readings  — id, patient_id, chw_id, timestamp, vitals (jsonb), notes
alert_log          — id, patient_id, chw_id, timestamp, type, status
```

---

## 4. Core Flows

### 4.1 Voice Check-in (AethexAI Primary)
```
Patient opens Check-in screen
  ↓
App checks AethexAI availability
  ↓ Available
AethexAI English voice session starts
Agent asks structured symptom questions
Patient speaks naturally
Transcript parsed → symptom object
  ↓
Save to SQLite (checkins, synced: false)
Trigger Risk Engine
Update home screen risk card
```

### 4.2 AI Chat Check-in (Fallback)
```
AethexAI unavailable detected
  ↓
AI Chat interface opens automatically
LLM asks same structured questions conversationally
Patient types responses
LLM parses responses → same symptom object schema
  ↓
Save to SQLite (source: 'chat', synced: false)
Trigger Risk Engine
```

### 4.3 Conjunctival Pallor Scan (Fully Offline)
```
Patient taps Anemia Scan
  ↓
Guided UI: instructions to pull down lower eyelid
Rear camera opens (expo-camera)
Patient captures photo
  ↓
Image passed to TFLite model (on-device, no internet)
Output: Normal / Mild Anaemia / Severe Anaemia + confidence
  ↓
Save to SQLite (scans, synced: false)
Trigger Risk Engine
```

### 4.4 Risk Engine Flow
```
Inputs: latest symptom log + fingertip PPG result + pallor result
        + obstetric history + last 3 risk events
  ↓
Step 1: Rule-based pre-scorer (offline, always runs)
  ↓
Step 2 (if online): LLM API call
  Input: structured signal payload
  Output: { level, explanation, actionCard }
  ↓
Save risk_event to SQLite
  ↓
Red Alert? → Alert Module
  Push notification → CHW (Expo Push)
  In-app alert → CHW dashboard
  Emergency call button → surfaces to patient
```

### 4.5 CHW Clinical Input Flow
```
CHW opens patient profile
  ↓
Taps "Add Clinical Reading"
Inputs: BP systolic/diastolic, weight, fundal height,
        fetal heart rate, free-text notes
  ↓
Save to SQLite (clinical_readings, synced: false)
Sync to backend when online
Reading appears in patient's own app history
```

### 4.6 Offline Sync Flow
```
App detects internet connectivity restored
  ↓
Sync Manager reads all SQLite records where synced = false
Batch POST to /api/sync
  ↓
On success: UPDATE synced = true in SQLite
Pull remote updates (CHW clinical readings) to local
```

---

## 5. Offline Capability Matrix

| Feature | Offline? | Fallback |
|---|---|---|
| AethexAI voice check-in | ❌ | AI chat (needs internet) |
| AI chat check-in | ❌ | — |
| fingertip PPG scan | ❌ | Symptom-only scoring |
| Conjunctival pallor scan | ✅ | Full functionality |
| Risk scoring | ✅ (rule-based) | Reduced fidelity |
| Emergency phone call | ✅ | tel: URI (native dialer) |
| Push notification to CHW | ❌ | In-app when CHW online |
| Health Card PDF export | ✅ | expo-print, no internet |
| Data storage | ✅ | SQLite |
| Sync to backend | ❌ | Queued until online |

---

## 6. Security & Privacy

| Concern | Approach |
|---|---|
| Auth tokens | Stored in expo-secure-store |
| Camera images | Processed in-memory only; never stored or transmitted raw |
| Local data | SQLite encrypted via expo-sqlite with encryption key |
| Data in transit | HTTPS only; JWT on all endpoints |
| Kin phone number | Stored locally; used only for tel: URI call |

---

## 7. Tech Stack Summary

| Layer | Technology |
|---|---|
| Mobile Framework | React Native (Expo SDK 51+) |
| Navigation | Expo Router |
| Camera | expo-camera |
| Local Storage | expo-sqlite |
| Secure Storage | expo-secure-store |
| Push Notifications | expo-notifications |
| PDF Export | expo-print |
| Voice Agent | AethexAI English Voice API |
| AI Chat Fallback | LLM API (Claude / OpenAI) |
| On-device ML | react-native-fast-tflite |
| Backend | Node.js + Express |
| Database | PostgreSQL |
| Auth | JWT |
| Hosting | Railway / Render |
