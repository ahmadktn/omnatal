Omnatal - Expo React Native Health App

Overview
--------
Omnatal is a mobile-first Expo application built with React Native, Expo Router, and TypeScript. It supports two main user roles: community health workers (CHWs) and patients. The app includes authentication, patient check-in flows, health scan screens, risk tracking, and clinical input interfaces for CHWs.

Key Features
------------
- Role-based login and onboarding for CHWs and patients
- Patient flow with:
  - home dashboard
  - daily check-in
  - anemia and blood pressure scan screens
  - health card and risk charts
  - timeline and notifications
  - profile editing
  - voice check-in and chat-style check-in screens
- CHW flow with:
  - patient list and patient detail pages
  - clinical input form
  - notifications and profile management
- Local data persistence using Expo SQLite and secure storage
- Offline-ready patterns and sync queue support
- Uses Zustand for state management and Zod for form validation

Project Structure
-----------------
- frontend/
  - app/ : Expo Router app routes and screen layouts
  - components/ : reusable UI and domain-specific components
  - constants/ : theme and route constants
  - db/ : local database schema and sync queue logic
  - hooks/ : custom React hooks such as camera, offline sync, and risk status
  - services/ : API, auth, CHW, patient, and mock data services
  - store/ : app state stores for auth, patient, and CHW data
  - types/ : shared TypeScript types and interfaces

Getting Started
---------------
1. Install dependencies:
   - npm install
   - or yarn install
2. Start the Expo development server:
   - npm run start
   - or yarn start
3. Run on a device or simulator:
   - npm run android
   - npm run ios
   - npm run web

Requirements
------------
- Node.js
- npm or Yarn
- Expo CLI installed globally (recommended)
- Android Studio / iOS simulator or Expo Go app for testing on a device

Notes
-----
- This repository contains the frontend Expo app only.
- Backend behavior is handled by local services and mock data in the current codebase.
- The app is configured for Expo SDK 56.

Contact
-------
Use the project files in `frontend/` to explore the app implementation, screens, and data flow.
