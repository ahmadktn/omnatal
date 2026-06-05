#!/usr/bin/env bash
set -euo pipefail

cd /app

echo "Running database migrations..."
alembic upgrade head

echo "Starting application..."
exec "$@"
