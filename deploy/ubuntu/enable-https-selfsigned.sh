#!/usr/bin/env bash
# HTTPS با گواهی self-signed برای IP — دوربین PWA (/m/) روی گوشی
# استفاده: sudo bash deploy/ubuntu/enable-https-selfsigned.sh 109.122.252.160
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

IP_OR_HOST="${1:-}"
if [[ -z "$IP_OR_HOST" && -f .env.deploy ]]; then
  # shellcheck disable=SC1091
  source .env.deploy 2>/dev/null || true
  IP_OR_HOST="${SITE_URL#https://}"
  IP_OR_HOST="${IP_OR_HOST#http://}"
  IP_OR_HOST="${IP_OR_HOST%%/*}"
fi

if [[ -z "$IP_OR_HOST" ]]; then
  echo "Usage: bash $0 <SERVER_IP_OR_DOMAIN>"
  exit 1
fi

SSL_DIR="$ROOT/deploy/ssl"
mkdir -p "$SSL_DIR"

CN="$IP_OR_HOST"
SAN="IP:${IP_OR_HOST}"
if [[ ! "$IP_OR_HOST" =~ ^[0-9.]+$ ]]; then
  SAN="DNS:${IP_OR_HOST}"
fi

openssl req -x509 -nodes -days 825 -newkey rsa:2048 \
  -keyout "$SSL_DIR/privkey.pem" \
  -out "$SSL_DIR/fullchain.pem" \
  -subj "/CN=${CN}" \
  -addext "subjectAltName=${SAN}"

chmod 644 "$SSL_DIR/fullchain.pem"
chmod 600 "$SSL_DIR/privkey.pem"

if [[ -f .env.deploy ]]; then
  BASE="https://${IP_OR_HOST}"
  for key in SITE_URL CORS_ORIGIN PUBLIC_APP_URL; do
    case "$key" in
      PUBLIC_APP_URL) val="${BASE}/m" ;;
      *) val="$BASE" ;;
    esac
    if grep -q "^${key}=" .env.deploy; then
      sed -i.bak "s|^${key}=.*|${key}=${val}|" .env.deploy
    else
      echo "${key}=${val}" >> .env.deploy
    fi
  done
  rm -f .env.deploy.bak
  grep -q '^NGINX_CONF=' .env.deploy \
    && sed -i.bak 's|^NGINX_CONF=.*|NGINX_CONF=./deploy/nginx/default-https.conf|' .env.deploy \
    || echo 'NGINX_CONF=./deploy/nginx/default-https.conf' >> .env.deploy
  rm -f .env.deploy.bak
  echo "✓ .env.deploy → https://${IP_OR_HOST} (و PUBLIC_APP_URL=/m)"
else
  echo "⚠ .env.deploy پیدا نشد — دستی CORS_ORIGIN و PUBLIC_APP_URL را https بگذارید"
fi

echo ""
echo "حالا:"
echo "  docker compose -f docker-compose.yml --env-file .env.deploy up -d --force-recreate nginx backend"
echo ""
echo "روی گوشی: https://${IP_OR_HOST}/m/"
echo "  (اول هشدار گواهی را بپذیرید — Advanced → Proceed)"
echo ""
echo "برای گواهی معتبر بدون هشدار، یک دامنه به IP وصل کنید و certbot بزنید."