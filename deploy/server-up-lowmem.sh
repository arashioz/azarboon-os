#!/usr/bin/env bash
# بیلد پشت‌سرهم (بدون parallel) — برای سرور 1–2GB RAM
set -euo pipefail
cd "$(dirname "$0")/.."
ENV_FILE="${DEPLOY_ENV_FILE:-.env.deploy}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "فایل $ENV_FILE نیست."
  exit 1
fi

export COMPOSE_BAKE=false
export DOCKER_BUILDKIT=1

C=(docker compose -f docker-compose.yml --env-file "$ENV_FILE")

echo "==> pull تصاویر آماده"
"${C[@]}" pull mongo nginx || true

echo "==> build backend (صبر…)"
"${C[@]}" build backend

echo "==> build frontend"
"${C[@]}" build frontend

echo "==> build mobile"
"${C[@]}" build mobile

echo "==> up"
"${C[@]}" up -d

echo "✓ تمام — docker compose ps"
"${C[@]}" ps