# Product Requirements Document
## Omnatal — AI-Powered Maternal Early Detection & Complication Prevention
**Version:** 2.0 | **Scope:** Hackathon MVP | **Platform:** React Native (Expo)

---

## 1. Product Overview

Omnatal is a voice-first, offline-capable React Native mobile app (Expo) with two role-based flows — **Patient** and **Community Health Worker (CHW)** — that monitors pregnant women continuously between antenatal care (ANC) visits. It detects early risk signals for **preeclampsia** and **postpartum hemorrhage (PPH)** using only the smartphone camera and AI — no external devices, lab tests, or consistent internet required.

### 1.1 Problem Being Solved

Pregnant women in sub-Saharan Africa attend an average of one ANC visit per pregnancy. Between visits, no one is watching. Life-threatening complications — preeclampsia and PPH — develop silently and go undetected until a crisis is already underway.

### 1.2 Target Users

| Persona | Description |
|---|---|
| **Primary — Pregnant Woman** | 18–40 years, rural or peri-urban Nigeria, low-to-mid digital literacy, Android smartphone, unreliable internet |
| **Secondary — CHW** | Community Health Worker managing 10–50 pregnant women in their area, Android smartphone, field conditions |

---

## 2. App Roles & Entry Point

On first launch, the user selects their role:
- **I am a Patient** → Patient onboarding flow
- **I am a CHW** → CHW onboarding flow

Each role has a completely separate home screen and navigation stack. Shared infrastructure: auth, notifications, API client, local storage.

---

## 3. Goals & Success Metrics

| Goal | Metric |
|---|---|
| Detect preeclampsia risk early | BP proxy trend flags before symptom peak |
| Detect PPH risk early | Conjunctival pallor scan flags anemia risk |
| Continuous monitoring between visits | ≥3 check-ins per week per active user |
| CHW clinical continuity | CHW can input and view BP + clinical data per patient |
| Works offline | Core AI features functional without internet |
| Emergency response | Red Alert reaches CHW within 60 seconds via push notification |
| Low barrier to use | Onboarding completed in <3 minutes |

---

## 4. User Stories

### Patient — Onboarding
- As a patient, I want to create a profile with my gestational age, obstetric history, and emergency contact so the app knows my baseline risk.
- As a patient, I want to register my husband/kin's phone number so they can be called in an emergency.

### Patient — Daily Check-in
- As a patient, I want to have a voice conversation with an AI agent (in English) that asks how I'm feeling so monitoring requires minimal effort.
- As a patient, when the voice agent is unavailable, I want to chat with an AI in text so I'm never blocked from logging my symptoms.

### Patient — Biomarker Scanning
- As a patient, I want to use my front camera to estimate my blood pressure so I can detect preeclampsia risk without a BP cuff.
- As a patient, I want to photograph my lower eyelid and get an anemia estimate so I can detect PPH risk without a blood test.
- As a patient, I want the anemia scan to work without internet.

### Patient — Risk & Alerts
- As a patient, I want a simple color-coded risk status after every check-in so I understand my situation immediately.
- As a patient, when I reach Red Alert, I want my CHW to be notified automatically.
- As a patient, I want a one-tap button that calls my registered kin in an emergency.

### Patient — Health Card
- As a patient, I want to export a PDF of my full pregnancy history to show my doctor at my ANC visit.

### CHW — Dashboard
- As a CHW, I want to see all my assigned patients and their current risk status at a glance.
- As a CHW, I want to receive a push notification immediately when any of my patients hits Red Alert.
- As a CHW, I want to tap into a patient's profile and see their full check-in and scan history.
- As a CHW, I want to input clinical readings (BP, weight, fundal height, etc.) when a patient visits the hospital so the record stays complete.

---

## 5. Functional Requirements

### 5.1 Auth & Role Selection
| ID | Requirement | Priority |
|---|---|---|
| F-01 | Role picker on first launch: Patient / CHW | Must Have |
| F-02 | Phone number + OTP or email/password registration | Must Have |
| F-03 | JWT auth for all API calls | Must Have |

### 5.2 Patient Onboarding
| ID | Requirement | Priority |
|---|---|---|
| F-04 | Collect: name, age, gestational week, gravida/parity, prior PPH, prior preeclampsia | Must Have |
| F-05 | Register emergency kin contact (name + phone number) | Must Have |
| F-06 | CHW assignment: enter CHW code or select from list | Should Have |
| F-07 | Save profile to SQLite locally + sync to backend | Must Have |

### 5.3 Voice Check-in (AethexAI — Primary)
| ID | Requirement | Priority |
|---|---|---|
| F-08 | Initiate AethexAI English voice session from check-in screen | Must Have |
| F-09 | Agent asks structured symptom questions (headache, vision, swelling, bleeding, appetite, supplements) | Must Have |
| F-10 | Parse transcript into structured symptom object | Must Have |
| F-11 | Save symptom log to SQLite (synced: false) | Must Have |
| F-12 | Trigger risk engine after each check-in | Must Have |

### 5.4 AI Chat Check-in (Fallback)
| ID | Requirement | Priority |
|---|---|---|
| F-13 | Detect AethexAI unavailability and surface chat fallback automatically | Must Have |
| F-14 | LLM-powered chat asks same structured symptom questions conversationally | Must Have |
| F-15 | Parse chat responses into same symptom object schema as voice | Must Have |
| F-16 | Save to SQLite (synced: false) with source: 'chat' flag | Must Have |

### 5.5 rPPG Scan (Preeclampsia Module)
| ID | Requirement | Priority |
|---|---|---|
| F-17 | Access front camera via expo-camera for fingertip placement | Must Have |
| F-18 | 20–30 second fingertip scan + PPG signal extraction | Must Have |
| F-19 | Output: HR, HRV, BP proxy (systolic/diastolic range), preeclampsia risk flag · Duration: 20–30 seconds | Must Have |
| F-20 | Save result to SQLite | Must Have |

### 5.6 Conjunctival Pallor Scan (PPH Module — Offline)
| ID | Requirement | Priority |
|---|---|---|
| F-21 | Guide patient to photograph inner lower eyelid via rear camera | Must Have |
| F-22 | Run TFLite pallor model on-device (fully offline) | Must Have |
| F-23 | Output: Normal / Mild Anaemia / Severe Anaemia | Must Have |
| F-24 | Save result to SQLite | Must Have |
| F-25 | Works with zero internet connection | Must Have |

### 5.7 Risk Engine
| ID | Requirement | Priority |
|---|---|---|
| F-26 | Fuse symptoms + rPPG + pallor + obstetric history into risk score | Must Have |
| F-27 | Output: Green / Yellow / Red + plain-language explanation + action card | Must Have |
| F-28 | Longitudinal trend detection across sessions | Must Have |
| F-29 | Rule-based offline scorer as fallback when LLM API unavailable | Must Have |
| F-30 | On Red: trigger alert module | Must Have |

### 5.8 Emergency Alert Module
| ID | Requirement | Priority |
|---|---|---|
| F-31 | On Red Alert: send push notification to assigned CHW (Expo Push) | Must Have |
| F-32 | On Red Alert: in-app alert visible on CHW dashboard | Must Have |
| F-33 | Emergency call button: one tap → `tel:` URI to registered kin | Must Have |
| F-34 | Emergency call button visible on every patient screen | Must Have |

### 5.9 CHW Dashboard
| ID | Requirement | Priority |
|---|---|---|
| F-35 | Patient list with name, gestational week, current risk status (color-coded) | Must Have |
| F-36 | Tap patient → view full check-in history, scan results, risk timeline | Must Have |
| F-37 | Input clinical readings: BP (systolic/diastolic), weight, fundal height, fetal heart rate, notes | Must Have |
| F-38 | Clinical readings saved to patient record and visible in patient's own app | Must Have |
| F-39 | Red Alert push notification with patient name and risk summary | Must Have |
| F-40 | One-tap call to patient from CHW dashboard | Must Have |

### 5.10 Health Card & Offline Sync
| ID | Requirement | Priority |
|---|---|---|
| F-41 | All data stored locally in SQLite (expo-sqlite) | Must Have |
| F-42 | Auto-sync to backend when internet detected | Must Have |
| F-43 | Export PDF Health Card: risk timeline, scan history, CHW clinical inputs | Must Have |
| F-44 | PDF generated on-device via expo-print (no internet needed) | Must Have |

---

## 6. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Offline** | Pallor scan, risk scoring (rule-based), health card export work with zero internet |
| **Performance** | TFLite model inference <10 seconds on mid-range Android |
| **Platform** | Android 8+ primary; iOS as stretch goal |
| **Privacy** | No biometric data stored raw; camera images processed in-memory only |
| **Auth** | JWT tokens; refresh token stored in SecureStore |
| **Notifications** | Expo Push Notifications for CHW alerts |

---

## 7. Out of Scope (MVP)

- Web dashboard for CHW
- Hospital system integration (HL7 / FHIR)
- Languages other than English (AethexAI)
- Gestational diabetes or sepsis modules
- Clinical validation / regulatory approval

---

## 8. Risks & Mitigations

| Risk | Mitigation |
|---|---|
| rPPG accuracy on dark skin tones | Frame as trend indicator not clinical diagnosis; pair with symptom data |
| AethexAI API unavailability | AI chat fallback auto-detects and activates |
| TFLite model accuracy for anemia | Use pre-validated open-source model; show confidence score |
| Expo push notifications in demo | Test on physical devices Day 1 |
| Scope creep on CHW features | CHW MVP = 4 screens only; no extras until core is done |
