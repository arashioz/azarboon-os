#!/usr/bin/env bash
# اوبونتو / Debian خام — نصب Git، Docker، فایروال پایه
# اجرا: sudo bash deploy/ubuntu/setup-fresh-server.sh
set -euo pipefail

docker_apt_suite() {
  # shellcheck source=/dev/null
  . /etc/os-release
  local id="${ID:-}"
  local codename="${VERSION_CODENAME:-}"
  local os docker_suite

  if [[ "$id" == "debian" ]]; then
    os=debian
    case "$codename" in
      trixie | sid | forky | "") docker_suite=bookworm ;;
      *) docker_suite="$codename" ;;
    esac
  elif [[ "$id" == "ubuntu" ]]; then
    os=ubuntu
    case "$codename" in
      trixie | sid | "" | oracular | plucky) docker_suite=noble ;;
      *) docker_suite="$codename" ;;
    esac
  else
    os=ubuntu
    docker_suite=noble
  fi

  echo "${os} ${docker_suite}"
}

if [[ "${EUID}" -ne 0 ]]; then
  echo "با sudo اجرا کنید: sudo bash $0"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive

echo "==> apt update & ابزار پایه"
apt-get update -y
apt-get install -y --no-install-recommends \
  ca-certificates \
  curl \
  git \
  gnupg \
  ufw \
  nano

echo "==> Docker (رسمی)"
if ! command -v docker >/dev/null 2>&1; then
  read -r docker_os docker_suite <<< "$(docker_apt_suite)"
  echo "    تشخیص: ${docker_os} suite=${docker_suite} ($(. /etc/os-release && echo "${PRETTY_NAME}"))"
  install -m 0755 -d /etc/apt/keyrings
  rm -f /etc/apt/sources.list.d/docker.list
  curl -fsSL "https://download.docker.com/linux/${docker_os}/gpg" -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  arch="$(dpkg --print-architecture)"
  echo "deb [arch=${arch} signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/${docker_os} ${docker_suite} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  if ! apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; then
    echo "⚠ مخزن رسمی ناموفق — نصب docker.io از خود توزیع"
    rm -f /etc/apt/sources.list.d/docker.list
    apt-get update -y
    apt-get install -y docker.io docker-compose-plugin || apt-get install -y docker.io
  fi
  systemctl enable --now docker
fi

echo "==> کاربر فعلی به گروه docker"
invoker="${SUDO_USER:-root}"
if [[ "$invoker" != "root" ]]; then
  usermod -aG docker "$invoker"
fi

echo "==> فایروال (SSH + HTTP)"
ufw --force reset || true
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo ""
docker --version
docker compose version
echo ""
echo "✓ نصب پایه تمام شد."
echo ""
echo "مراحل بعد (با کاربر عادی، نه root):"
echo "  1) newgrp docker   # یا logout/login"
echo "  2) git clone <repo-url> ~/azarboon && cd ~/azarboon"
echo "  3) cp .env.deploy.example .env.deploy && nano .env.deploy"
echo "  4) docker compose --env-file .env.deploy up -d --build"
echo ""
echo "پنل: http://IP/   |   موبایل: http://IP/m/   |   API: http://IP/api/health"