#!/usr/bin/env bash
# یک‌بار روی خود سرور (بعد از rsync و ساخت .env.deploy)
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose --env-file .env.deploy up -d --build