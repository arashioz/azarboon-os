#!/usr/bin/env bash
# همگام‌سازی پروژه روی سرور + بیلد docker (پیش‌فرض: فرانت + موبایل + nginx)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${DEPLOY_ENV_FILE:-$ROOT/.env.deploy}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "فایل $ENV_FILE نیست. اول: cp .env.deploy.example .env.deploy"
  exit 1
fi

# shellcheck disable=SC1090
set -a
source "$ENV_FILE"
set +a

: "${DEPLOY_SSH:?در .env.deploy مقدار DEPLOY_SSH را بگذارید، مثلاً ubuntu@1.2.3.4}"
DEPLOY_PATH="${DEPLOY_PATH:-/opt/azarboon}"
MODE="${1:-ui}"

RSYNC_EXCLUDES=(
  --exclude node_modules
  --exclude .git
  --exclude frontend/node_modules
  --exclude frontend/.next
  --exclude mobile/node_modules
  --exclude mobile/dist
  --exclude mobile/.expo
  --exclude backend/node_modules
  --exclude backend/dist
  --exclude backend/uploads
  --exclude uploads
  --exclude .env.deploy
  --exclude backend/.env
  --exclude frontend/.env.local
  --exclude mobile/.env
  --exclude '*.log'
  --exclude .DS_Store
)

echo "→ rsync به $DEPLOY_SSH:$DEPLOY_PATH"
rsync -avz --delete "${RSYNC_EXCLUDES[@]}" "$ROOT/" "$DEPLOY_SSH:$DEPLOY_PATH/"

REMOTE_CMD="cd '$DEPLOY_PATH' && docker compose -f docker-compose.yml --env-file .env.deploy"

case "$MODE" in
  ui)
    SERVICES="frontend mobile nginx"
  echo "→ rebuild روی سرور: $SERVICES"
  ssh "$DEPLOY_SSH" "$REMOTE_CMD up -d --build $SERVICES"
    ;;
  all)
    echo "→ rebuild کل استک روی سرور"
    ssh "$DEPLOY_SSH" "$REMOTE_CMD up -d --build"
    ;;
  *)
    echo "استفاده: $0 [ui|all]   — ui فقط فرانت+موبایل+nginx (پیش‌فرض)"
    exit 1
    ;;
esac

echo "✓ تمام. پنل: /   موبایل: /m/"