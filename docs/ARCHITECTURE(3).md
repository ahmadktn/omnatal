# Architecture Document
## Omnatal — Mermaid Diagrams & Component Map
**Version:** 2.0 | **Platform:** React Native (Expo)

---

## 1. High-Level System Architecture

```mermaid
graph TB
    subgraph APP["📱 React Native App (Expo)"]
        ROLE[Role Router\nPatient / CHW]

        subgraph PATIENT["Patient Flow"]
            P_HOME[Home Dashboard]
            P_CHECKIN[Check-in Screen]
            P_RPPG[BP Scan\nFingertip PPG Engine]
            P_PALLOR[Anemia Scan\nTFLite · Offline]
            P_RISK[Risk Detail\nAction Card]
            P_HEALTH[Health Card\nexpo-print]
            P_CALL[Emergency Call\ntel: URI]
        end

        subgraph CHW["CHW Flow"]
            C_HOME[Patient List\nRisk Overview]
            C_PATIENT[Patient Detail\nHistory View]
            C_INPUT[Clinical Input\nBP · Weight · Notes]
            C_ALERT[Red Alert\nPush Notification]
        end

        subgraph CORE["Shared Core"]
            SQLITE[(SQLite\nexpo-sqlite)]
            SYNC[Sync Manager]
            NOTIF[expo-notifications]
        end
    end

    subgraph BACKEND["☁️ Backend (Node/Express + PostgreSQL)"]
        AUTH[Auth Service]
        SYNCAPI[Sync API]
        RISKAPI[Risk API]
        ALERTSVC[Alert Service]
        CHWAPI[CHW Clinical API]
        DB[(PostgreSQL)]
    end

    subgraph EXTERNAL["🌐 External Services"]
        AETHEX[AethexAI\nEnglish Voice Agent]
        LLM[LLM API\nClaude / OpenAI]
        EXPO_PUSH[Expo Push\nNotification Service]
    end

    ROLE --> PATIENT
    ROLE --> CHW
    PATIENT --> CORE
    CHW --> CORE
    SYNC --> SYNCAPI
    P_CHECKIN -->|"Primary"| AETHEX
    P_CHECKIN -->|"Fallback"| LLM
    RISKAPI --> LLM
    ALERTSVC --> EXPO_PUSH
    EXPO_PUSH --> NOTIF
    SYNCAPI --> DB
    RISKAPI --> DB
    CHWAPI --> DB
    AUTH --> DB
```

---

## 2. Role-Based App Flow

```mermaid
flowchart TD
    LAUNCH([App Launch]) --> AUTH_CHECK{Authenticated?}
    AUTH_CHECK -->|No| LOGIN[Login / Register Screen]
    AUTH_CHECK -->|Yes| ROLE_CHECK{User Role?}
    LOGIN --> ROLE_SELECT[Select Role:\nPatient / CHW]
    ROLE_SELECT --> ONBOARD[Role Onboarding]
    ONBOARD --> ROLE_CHECK
    ROLE_CHECK -->|Patient| P_HOME[Patient Home\nRisk Status Card]
    ROLE_CHECK -->|CHW| C_HOME[CHW Home\nPatient List]
```

---

## 3. Check-in Flow (Voice + Chat Fallback)

```mermaid
sequenceDiagram
    actor P as Patient
    participant APP as React Native App
    participant AEX as AethexAI
    participant LLM as LLM API
    participant DB as SQLite

    P->>APP: Opens Check-in Screen
    APP->>AEX: Ping availability check

    alt AethexAI Available
        AEX-->>APP: Available
        APP->>AEX: Start English voice session
        AEX->>P: "Hello! How are you feeling today?"
        P->>AEX: Speaks symptoms
        AEX-->>APP: Structured symptom transcript
    else AethexAI Unavailable
        AEX-->>APP: Unavailable
        APP->>P: Opens AI Chat interface
        LLM->>P: "Hi! Let's check in. Do you have any headaches?"
        P->>APP: Types responses
        LLM-->>APP: Parsed symptom object
    end

    APP->>DB: Save check-in (synced: false)
    APP->>LLM: Risk Engine call (if online)
    LLM-->>APP: Risk level + explanation + action card
    APP->>DB: Save risk_event
    APP->>P: Display risk status
```

---

## 4. Biomarker Scanning Flow

```mermaid
flowchart TD
    SCAN_START([Patient taps Scan]) --> WHICH{Scan Type}

    WHICH -->|BP Scan| RPPG_ANIM[Animated illustration\nfinger on front camera]
    RPPG_ANIM --> RPPG_CAM[Front camera opens\nFinger placement detected]
    RPPG_CAM --> RPPG_REC[20–30s fingertip PPG\nHaptic confirms start]
    RPPG_REC --> RPPG_OUT[HR · HRV · BP proxy]
    RPPG_OUT --> RPPG_FLAG{Elevated BP?}
    RPPG_FLAG -->|Yes| PE_RISK[🔴 Preeclampsia Signal]
    RPPG_FLAG -->|No| PE_OK[🟢 BP Normal]

    WHICH -->|Anemia Scan| PAL_GUIDE[Guided eyelid\ninstructions]
    PAL_GUIDE --> PAL_CAP[Rear camera capture\nexpo-camera]
    PAL_CAP --> TFLITE[TFLite inference\n⚡ On-device · Offline]
    TFLITE --> PAL_OUT[Normal /\nMild Anaemia / Severe]
    PAL_OUT --> PAL_FLAG{Low Hb?}
    PAL_FLAG -->|Yes| PPH_RISK[🔴 PPH Risk Signal]
    PAL_FLAG -->|No| PPH_OK[🟢 Hb Normal]

    PE_RISK --> SAVE[Save to SQLite]
    PE_OK --> SAVE
    PPH_RISK --> SAVE
    PPH_OK --> SAVE
    SAVE --> RISK[Trigger Risk Engine]
```

---

## 5. Risk Engine & Alert Flow

```mermaid
flowchart TD
    INPUTS["Signal Inputs:\n• Symptom log\n• fingertip PPG result\n• Pallor result\n• Obstetric history\n• Last 3 risk events"]

    INPUTS --> RULE[Rule-Based Scorer\n✅ Always runs · Offline]
    RULE --> NET{Internet\nAvailable?}
    NET -->|Yes| LLM[LLM API\nClinical reasoning]
    NET -->|No| RULE_OUT[Rule-based output\nGreen/Yellow/Red]

    LLM --> LLM_OUT[Risk level\nExplanation\nAction card]
    LLM_OUT --> SAVE[Save risk_event\nSQLite]
    RULE_OUT --> SAVE

    SAVE --> RED{Red Alert?}
    RED -->|Yes| PUSH[Expo Push →\nCHW device]
    RED -->|Yes| INAPP[In-app alert\nCHW dashboard]
    RED -->|Yes| CALL[Surface emergency\ncall button to patient]
    RED -->|No| DASH[Update patient\ndashboard]
```

---

## 6. CHW Flow

```mermaid
flowchart TD
    CHW_HOME[CHW Home\nPatient List] --> SELECT[Tap patient]
    SELECT --> DETAIL[Patient Detail\nRisk timeline · Check-in history · Scans]
    DETAIL --> INPUT[Tap: Add Clinical Reading]
    INPUT --> FORM["Input:\n• BP systolic / diastolic\n• Weight\n• Fundal height\n• Fetal heart rate\n• Notes"]
    FORM --> SAVE[Save to SQLite\nsynced: false]
    SAVE --> SYNC{Online?}
    SYNC -->|Yes| BACKEND[Sync to backend\nAppears in patient app]
    SYNC -->|No| QUEUE[Queue for sync\nwhen online]

    ALERT([🔴 Red Alert received]) --> NOTIF[Push notification\npatient name + risk]
    NOTIF --> CHW_HOME
```

---

## 7. Offline Sync Flow

```mermaid
sequenceDiagram
    participant APP as React Native App
    participant SQLITE as SQLite (Local)
    participant SYNC as Sync Manager
    participant API as Backend API

    APP->>SQLITE: Save record (synced: false)
    Note over APP: ... time passes, offline ...
    APP->>SYNC: Network connectivity restored
    SYNC->>SQLITE: Query all records where synced = false
    SQLITE-->>SYNC: Unsynced batch
    SYNC->>API: POST /api/sync (batch payload)
    API-->>SYNC: 200 OK
    SYNC->>SQLITE: UPDATE synced = true
    API->>SYNC: Pull CHW clinical readings
    SYNC->>SQLITE: Upsert remote updates
```

---

## 8. Component Map

```mermaid
graph LR
    subgraph SCREENS["Screens"]
        S1[Role Select]
        S2[Patient Onboarding]
        S3[Patient Home]
        S4[Check-in\nVoice + Chat]
        S5[BP Scan]
        S6[Anemia Scan]
        S7[Risk Detail]
        S8[Health Card]
        S9[CHW Home]
        S10[Patient Detail]
        S11[Clinical Input]
    end

    subgraph MODULES["Modules"]
        M1[AethexAI Voice]
        M2[AI Chat LLM]
        M3[Fingertip PPG Engine]
        M4[TFLite Pallor]
        M5[Risk Engine]
        M6[Alert Module]
        M7[Sync Manager]
        M8[Health Card PDF]
        M9[Emergency Call]
    end

    S4 --> M1
    S4 --> M2
    S5 --> M3
    S6 --> M4
    S7 --> M5
    S3 --> M6
    S8 --> M8
    S3 --> M9
    S9 --> M6
    M7 --> S3
    M7 --> S9
```

---

## 9. Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | React Native (Expo SDK 51+) | Single codebase, fast build |
| Navigation | Expo Router | File-based routing |
| Camera | expo-camera | Front camera (fingertip PPG) + rear camera (pallor scan) |
| Local Storage | expo-sqlite | Structured local DB |
| Secure Storage | expo-secure-store | JWT tokens |
| Push Notifications | expo-notifications | CHW Red Alert delivery |
| PDF Export | expo-print | On-device Health Card |
| Voice Agent | AethexAI English API | Primary check-in |
| AI Chat Fallback | LLM API (Claude/OpenAI) | Symptom collection fallback |
| On-device ML | react-native-fast-tflite | Offline pallor inference |
| Backend | Node.js + Express | REST API |
| Database | PostgreSQL | Persistent backend store |
| Auth | JWT + expo-secure-store | Stateless auth |
| Hosting | Railway / Render + Expo EAS | Hackathon deployment |
