# Action Plan: Omnatal Backend Implementation & Integration

This document outlines the proposed steps to implement the backend for Omnatal and integrate it with the existing TypeScript-based engine and Cencori AI agents.

## 1. Project Foundation & Infrastructure
- **Initialize FastAPI:** Set up the project structure based on `BACKEND_PRD.md`.
- **Database Setup:** Configure PostgreSQL with SQLAlchemy (async) and Alembic for migrations.
- **Security & Auth:** 
    - Implement AES-256-GCM encryption for ALL PII fields (Phone, Name, Kin details, etc.).
    - Implement JWT-based authentication for Patients and CHWs.
    - Configure CORS and Rate Limiting.

## 2. Data Modeling & API Endpoints
- **Core Models:** Implement SQLAlchemy models for `User`, `PatientProfile`, `Checkin`, `Scan`, `RiskEvent`, and `ClinicalReading`.
- **Auth API:** Endpoints for `/register`, `/login`, and `/refresh`.
- **Sync Engine:** 
    - Implement a robust batch sync endpoint (`POST /api/v1/sync`) that handles `local_id` for idempotency.
    - Implement the pull endpoint (`GET /api/v1/sync/pull`) for fetching CHW updates.

## 3. TypeScript Engine Integration
- **Schema Alignment:** Ensure Python Pydantic schemas perfectly match the TypeScript interfaces in `omnatalModels.ts`.
- **Logic Mirroring:** Implement the rule-based risk scoring in Python, mirroring the logic in `omnatalAiEngine.ts` to ensure consistent results between offline (mobile) and online (backend) modes.

## 4. AI Agent & Risk Engine (Cencori Integration)
- **Cencori Service:** Integrate Cencori, focusing on the chat endpoint for AI-assisted symptom collection and risk assessment.
- **Risk Evaluation Logic:** 
    - Rule-based pre-score.
    - Deep analysis via Cencori Chat.
    - Robust fallback to rule-based scoring if the AI service is unavailable.

## 5. CHW & Alerts
- **CHW Dashboard:** API for patient management and viewing risk timelines.
- **Push Notifications:** Integrate Expo Push API to send "Red Alerts" to CHWs when a patient's risk level reaches "RED".

## 6. Validation & Testing
- **Unit Tests:** Focus on the Sync Engine (idempotency) and the Risk Scorer (accuracy).
- **Integration Check:** Verify end-to-end flow from TypeScript-based data structures to Python processing.
