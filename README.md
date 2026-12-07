# Omnatal — AI-assisted maternal health monitoring

Omnatal is an offline-first mobile app for catching two of the deadliest pregnancy complications — **preeclampsia** and **postpartum haemorrhage (PPH)** — between antenatal visits, using only a smartphone camera and a lightweight clinical check-in.

Built as a hackathon MVP for low-resource Nigerian settings: patients and community health workers (CHWs) each get a separate, role-based flow; the app keeps working through patchy connectivity and syncs when a network returns.

> **Status:** hackathon MVP, not a medical device. Risk flags are screening prompts for a clinician, not diagnoses.

## The problem

Pregnant women in sub-Saharan Africa attend an average of one antenatal care (ANC) visit per pregnancy. Between visits, no one is watching. Preeclampsia and PPH can develop silently and are often only caught during a crisis. The people most affected are rural and peri-urban patients on low-end Android phones with unreliable internet, and CHWs managing 10–50 women each in the field.

## What the app does

**Patient flow**
- Onboarding, OTP verification, and a personal pregnancy timeline
- Daily symptom and vitals check-ins, including a voice check-in
- Camera-based screening screens: blood-pressure proxy trend and conjunctival pallor (anaemia) scan
- Risk detail view with plain-language guidance and a shareable health card
- Local-first storage so check-ins survive offline periods

**CHW flow**
- Patient roster with risk status at a glance
- Clinical data entry (BP and related observations) for women under their care
- Notifications when a patient's risk trend changes
- Patient detail view with history and prior assessments

## Architecture

```
Expo / React Native app
  ├── patient screens ──┐
  ├── CHW screens ──────┤
  ├── local SQLite queue ──► /sync
  ├── camera frames ───────► /risk
  └── voice check-in ──────► /voice
                              │
                    FastAPI application
                    ├── auth (JWT, bcrypt/argon2, OTP)
                    ├── risk scoring service
                    ├── AI provider service (Cencori)
                    ├── sync and push services
                    └── PostgreSQL (SQLAlchemy async + Alembic)
```

The backend is intentionally offline-tolerant: the client can keep recording check-ins locally and replay them through the sync endpoint, while the server owns identity, risk scoring, and the clinical record.

## Tech stack

| Layer | Choice |
| :--- | :--- |
| Mobile | Expo 54, React Native 0.81, Expo Router, Zustand, React Hook Form + Zod |
| Device features | `expo-camera`, `expo-sqlite`, `expo-secure-store`, `react-native-webrtc` |
| API | Python 3.13+, FastAPI, Pydantic v2 |
| Data | PostgreSQL 15, SQLAlchemy 2.0 (async), Alembic |
| Auth & security | JWT, bcrypt/argon2, field encryption, rate limiting (SlowAPI) |
| AI | Cencori provider + Aethex agent integration |
| Ops | Docker Compose, Loguru |

## Project structure

```
frontend/          Expo app (app/, components/, services/, store/, db/)
backend/
  app/routers/     auth, patient, chw, risk, sync, device, voice
  app/services/    risk scoring, AI provider, sync, push, encryption
  app/models/      SQLAlchemy models
  alembic/         database migrations
  tests/
docs/              PRD, system design, architecture, work plan
documentation/     Docusaurus site
```

## Running locally

### 1. Backend

**Requirements:** Python 3.13+, PostgreSQL 15+, and [`uv`](https://docs.astral.sh/uv/).

```bash
cd backend
uv sync
```

Create `backend/.env` from the example and fill in the secrets:

```bash
cp backend/.env.example backend/.env
```

```dotenv
DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/omnatal
JWT_ACCESS_SECRET=change-me
ENCRYPTION_KEY=change-me
CENCORI_API_KEY=
CENCORI_MODEL=
AETHEX_API_KEY=
AETHEX_AGENT_ID=
```

Then apply migrations and start the API:

```bash
uv run alembic upgrade head
uv run uvicorn app.main:app --reload --port 8000
```

API docs: <http://localhost:8000/docs>.

### 2. Database + API with Docker

The provided `docker-compose.yml` expects an external `dokploy-network` (a deployment detail from the original host). Create it once, or remove the `networks` block if you are not deploying behind Dokploy:

```bash
docker network create dokploy-network
docker compose up --build
```

### 3. Mobile app

**Requirements:** Node.js, pnpm, and Expo (Expo Go or a development build).

```bash
cd frontend
pnpm install
pnpm start        # Expo dev server
pnpm android      # native build
pnpm ios          # native build (macOS)
```

Set the API base URL used by `frontend/services/api.ts` to your backend. On an Android emulator, `localhost` points at the emulator itself — use `10.0.2.2` or your machine's LAN IP.

## Documentation

Product and architecture documents are in [`docs/`](docs/): PRD, system design, work plan, and UX flow. The original scope is a hackathon MVP, so the documents are a good record of what was intentionally left out.

## Known limitations

- Risk models are untuned screening heuristics and have not been clinically validated.
- Offline sync uses client-generated events; conflict handling is deliberately simple.
- OTP delivery and push notifications depend on external providers that must be configured.
