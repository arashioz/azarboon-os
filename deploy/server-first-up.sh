#!/usr/bin/env bash
# یک‌بار روی سرور — اگر OOM شد: bash deploy/server-up-lowmem.sh
set -euo pipefail
cd "$(dirname "$0")/.."
export COMPOSE_BAKE=false
bash deploy/server-up-lowmem.sh