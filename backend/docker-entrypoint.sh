#!/usr/bin/env bash
set -euo pipefail

cd /app

echo "Running database migrations..."
# alembic upgrade head
# cd backend
alembic revision -m "add phone_hash to users" --autogenerate
alembic upgrade head

echo "Starting application..."
exec "$@"
