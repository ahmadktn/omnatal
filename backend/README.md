# Omnatal Backend

The Omnatal Backend is a robust, secure, and offline-tolerant API designed to support maternal health monitoring in resource-constrained environments. It serves as the central hub for data synchronization, risk assessment, and clinical management.

## 🚀 Quick Start

### Prerequisites
- Python 3.13+
- PostgreSQL 16+
- [uv](https://github.com/astral-sh/uv) (recommended) or pip

### Installation

1. **Clone the repository and navigate to the backend directory:**
   ```bash
   cd backend
   ```

2. **Set up the virtual environment and install dependencies:**
   Using `uv`:
   ```bash
   uv sync
   ```
   Or using `pip`:
   ```bash
   pip install -r requirements.txt
   ```

3. **Configure Environment Variables:**
   Copy the example environment file and update the values:
   ```bash
   cp .env.example .env
   ```
   Ensure `DATABASE_URL`, `JWT_ACCESS_SECRET`, and `ENCRYPTION_KEY` are properly set.

4. **Run Database Migrations:**
   ```bash
   alembic upgrade head
   ```

5. **Start the Development Server:**
   ```bash
   python app/main.py
   ```
   The API will be available at `http://localhost:8000`.

### Docker

If you prefer Docker, the backend image now runs Alembic migrations automatically on startup. Use this compose setup for local deployment:

```bash
cd ..
docker compose up --build
```

The backend container will wait for PostgreSQL, apply `alembic upgrade head`, and then start `uvicorn`.

## 🛠 Tech Stack

| Layer | Choice |
| --- | --- |
| **Language** | Python 3.13+ |
| **Framework** | FastAPI |
| **Database** | PostgreSQL 16 |
| **ORM** | SQLAlchemy 2.0 (Async) |
| **Migrations** | Alembic |
| **Validation** | Pydantic v2 |
| **Auth** | JWT (python-jose) + bcrypt |
| **Rate Limiting** | SlowAPI |
| **Logging** | Loguru |

## 📁 Project Structure

```text
backend/
├── app/
│   ├── main.py           # Entry point & router registration
│   ├── config.py         # Pydantic settings configuration
│   ├── database.py       # DB engine & session management
│   ├── dependencies.py   # Shared dependencies (Auth, DB)
│   ├── models/           # SQLAlchemy ORM models
│   ├── schemas/          # Pydantic request/response schemas
│   ├── routers/          # API endpoint definitions
│   ├── services/         # Business logic layer
│   ├── middleware/       # Custom middlewares (Rate limiting, etc.)
│   └── utils/            # Helper functions (Encryption, JWT)
├── alembic/              # Database migration scripts
├── tests/                # Pytest suite
└── requirements.txt      # Project dependencies
```

## 🔐 Key Features

- **Offline-Tolerant Sync:** Handles batched and out-of-order data using `local_id` for idempotency.
- **AI Risk Engine:** Hybrid approach combining rule-based scoring with LLM-powered clinical reasoning.
- **PII Encryption:** Sensitive health data (Name, Phone, etc.) is encrypted at the application layer using AES-256-GCM.
- **Role-Based Access:** Distinct permissions for Patients and Community Health Workers (CHWs).
- **Rate Limiting:** Protects sensitive endpoints (Auth, Risk Evaluation) from abuse.

## 📖 API Documentation

When running in development mode, interactive documentation is available:
- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **Health Check:** `GET /health`

## 🧪 Testing

Run the test suite using `pytest`:
```bash
pytest
```

## ⚠️ Pending Migrations
The following migrations need to be generated and run once the database is available:
- Add `facility_name` to `chw_profiles` table.
```bash
uv run alembic revision --autogenerate -m "add_facility_name_to_chw_profiles"
uv run alembic upgrade head
```

---
*Omnatal - Empowering Maternal Health Everywhere.*
