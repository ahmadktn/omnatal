# Security & PII Protection

Omnatal handles sensitive maternal health data. Our security model focuses on protecting **Personally Identifiable Information (PII)** at rest, in transit, and through strict access control.

## 🔐 Application-Layer Encryption

We employ **AES-256-GCM** encryption for highly sensitive fields *before* they are written to the database. This ensures that even in the event of a database compromise, patient identities remain protected.

### Encrypted Fields
- **Patient:** `full_name`, `phone`, `kin_name`, `kin_phone`.
- **CHW:** `full_name`, `phone`.
- **User:** `email`.

### Technical Specification
- **Algorithm:** AES-256 in Galois/Counter Mode (GCM).
- **Library:** `cryptography` (Python).
- **Format:** The stored string is a base64-encoded combination of the 12-byte nonce and the ciphertext: `base64(nonce + ciphertext)`.
- **Key Management:** The 32-byte encryption key is stored as a hex string in the `ENCRYPTION_KEY` environment variable.

## 🛡 Authentication & Authorization

### JWT Token Strategy
- **Access Tokens:** Short-lived (15 minutes) for active sessions.
- **Refresh Tokens:** Long-lived (30 days) stored as hashes in the database for secure session persistence.
- **Claims:** Tokens include the `user_id` and `role` (`patient` or `chw`).

### Role-Based Access Control (RBAC)
FastAPI dependencies are used to enforce role requirements at the route level:
- `@require_role("patient")`: Restricts access to patient-only features (e.g., submitting check-ins).
- `@require_role("chw")`: Restricts access to clinical features (e.g., viewing the patient list).

## 🚀 Infrastructure Security

- **Rate Limiting:** Implemented via `slowapi` to protect against brute-force attacks on Auth endpoints and resource exhaustion on AI endpoints.
- **UUIDs:** All database records use UUIDs instead of sequential integers, preventing ID enumeration attacks.
- **Environment Isolation:** Configuration is managed via Pydantic Settings, ensuring secrets are never hardcoded and are validated on application startup.
- **Production Hardening:**
    - `docs_url` is disabled in non-development environments.
    - Detailed stack traces are suppressed in production responses.
    - CORS is restricted to known app origins.

## 📂 Key Files
- `backend/app/utils/encryption.py`: AES-256-GCM implementation.
- `backend/app/utils/jwt.py`: Token generation and verification.
- `backend/app/dependencies.py`: Auth and role-guard dependencies.
- `backend/app/middleware/rate_limit.py`: Rate limiting configuration.
