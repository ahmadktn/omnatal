# Omnatal User Flow & UX Analysis

This document outlines the current structural flows of your React Native application and provides actionable UX recommendations to improve the overall experience.

---

## 1. Onboarding & Authentication Flow

```mermaid
graph TD
    A[App Launch] --> B[Splash Screen]
    B --> |Authenticated?| C{Check Role}
    B --> |Not Authenticated| D[Role Selection Screen]
    
    D --> E[Login Screen]
    D --> F[Register: Patient]
    D --> G[Register: CHW]
    
    F --> |Multi-step Form| H[Verify OTP]
    G --> |Form| H
    E --> C
    H --> C
    
    C --> |Patient| I[Patient Home]
    C --> |CHW| J[CHW Home]
```

---

## 2. Patient Experience Flow

```mermaid
graph TD
    A[Patient Tab Nav] --> B[Home]
    A --> C[Check-in Hub]
    A --> D[Scans Hub]
    A --> E[Timeline]
    A --> F[Profile]

    B --> |Alerts| G[Risk Details]
    B --> |Alerts| H[Notifications]
    
    C --> I[Voice Check-in AI]
    C --> J[Chat Check-in AI]
    
    D --> K[Blood Pressure Scan]
    D --> L[Anemia Scan]
    
    F --> M[Edit Profile]
    F --> N[Health Card]
    F --> O[Daily History]
```

---

## 3. Community Health Worker (CHW) Flow

```mermaid
graph TD
    A[CHW Tab Nav] --> B[Dashboard]
    A --> C[Patients List]
    A --> D[Profile]

    B --> |View Alerts| E[Notifications]
    
    C --> F[Patient Detail View]
    F --> |Record Vitals| G[Clinical Input Form]
    
    D --> H[Edit CHW Info]
```

---

## UX Improvement Recommendations

Based on the file structure and current flows, here are several high-impact UX enhancements you can make to elevate the app from feeling like a standard tool to a premium, deeply empathetic experience:

### A. Patient Onboarding & Engagement
1. **Progressive Profiling:** Instead of a heavy multi-step registration (`register-patient.tsx`), only ask for the absolute basics upfront (Name, Phone, Password). Collect the remaining data (Pregnancy Info, Emergency Contacts) contextually via interactive "setup cards" on the Home dashboard over the first week. This massively reduces drop-off rates.
2. **Beautiful Empty States:** When a patient visits the `timeline.tsx` or `screens/daily-history.tsx` for the first time, avoid blank screens. Use soft, beautifully illustrated empty states encouraging them to do their first AI check-in.
3. **Reassuring Micro-interactions:** Add haptic feedback and gentle, celebrating animations when a patient successfully completes a `voice-checkin` or `scan`. Pregnancy tracking can cause anxiety; the UI should feel exceptionally calming.

### B. Community Health Worker (CHW) Efficiency
1. **Quick Action Floating Button:** On the CHW `index.tsx` or `patients.tsx`, add a persistent Floating Action Button (FAB) or a bottom sheet swipe up to quickly jump to the `clinical-input.tsx` form. Field workers are often holding devices with one hand while interacting with patients, so one-tap access to logging vitals is crucial.
2. **Dynamic Triaging:** Ensure the `patients.tsx` list automatically sorts patients by **Risk Level** (High, Medium, Low) and uses clear Red/Yellow/Green visual indicators.
3. **Contextual History:** Inside `patient-detail.tsx`, embed mini-charts showing the trend of the patient's vitals over time, rather than just raw numbers, allowing the CHW to spot anomalies instantly.

### C. General Aesthetics & Navigation
1. **Deep Linking / Push Routing:** If a CHW receives a push notification about a high-risk patient, tapping it should route them directly to the `patient-detail.tsx` screen, skipping the dashboard entirely.
2. **Skeleton Loaders:** When fetching data for `home.tsx` or `patients.tsx`, use skeleton loaders rather than generic spinning wheels. This tricks the brain into perceiving the app as significantly faster.
3. **Glassmorphism & Gradients:** Apply subtle glassmorphism (translucency and blur) on floating headers and use warm, soothing gradients in the background to modernize the interface.
