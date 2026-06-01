# Omnatal Backend Implementation Checklist

This checklist tracks the progress of the Omnatal backend implementation. Items marked with [x] are completed.

## 1. Foundation & Core Infrastructure
- [x] Project structure and directory layout
- [x] Dependency management (`requirements.txt`)
- [x] Configuration management (`app/config.py` with Pydantic Settings)
- [x] Database engine and session factory (`app/database.py`)
- [x] Structured logging with Loguru
- [x] Global error handlers and standard response envelope

## 2. Security & Encryption
- [x] AES-256-GCM encryption/decryption utility (`app/utils/encryption.py`)
- [x] SQLAlchemy `EncryptedString` type decorator for automatic PII protection
- [x] JWT token generation and verification utility
- [x] Password hashing with Passlib (bcrypt)
- [x] Rate limiting middleware for auth endpoints
- [x] CORS configuration

## 3. Data Modeling (SQLAlchemy)
- [x] User model (Phone, Role, Auth)
- [x] Patient Profile model (Obstetric history, Kin details)
- [x] CHW Profile model
- [x] Check-in model (Symptoms, Transcript)
- [x] Scan model (PPG, Pallor results)
- [x] Risk Event model (Level, Explanation, Action Card)
- [x] Clinical Reading model (CHW inputs)
- [x] Database migrations setup (Alembic)

## 4. Authentication API
- [x] User Registration (Patient & CHW roles)
- [x] Login with JWT access/refresh token pair
- [x] Token refresh endpoint
- [x] Logout / Token revocation
- [x] Device token registration (for Push Notifications)

## 5. Sync Engine (Offline Tolerance)
- [x] Pydantic schemas for batch sync
- [x] Idempotency logic using `local_id`
- [x] Batch Push Service (`POST /api/v1/sync`)
- [x] Pull Service (`GET /api/v1/sync/pull` for CHW updates)

## 6. Risk Engine & AI Integration
- [x] Cencori AI Service integration (Chat endpoint)
- [x] Rule-based risk scorer (Mirror of TypeScript logic)
- [x] Unified Risk Evaluation endpoint (`POST /api/v1/risk/evaluate`)
- [x] Hybrid logic: Rule-based -> Cencori -> Fallback
- [x] Risk history and latest status endpoints

## 7. CHW Features & Alerts
- [x] CHW Patient list API
- [x] Patient detail view API (Timeline, Scans)
- [x] Clinical reading submission API
- [x] Expo Push Notification service
- [x] "Red Alert" trigger logic (Auto-push to CHW)

## 8. Validation & Documentation
- [x] OpenAPI (Swagger) documentation setup
- [x] Unit tests for Encryption and Sync logic
- [x] Integration tests for Risk Engine
- [x] Final PII audit (Ensure all sensitive fields are encrypted)
