#!/usr/bin/env bash
# VPS کم‌رم — 2GB swap (یک‌بار با sudo)
set -euo pipefail
[[ "${EUID}" -eq 0 ]] || { echo "sudo bash $0"; exit 1; }

if swapon --show | grep -q /swapfile; then
  echo "swap فعال است:"
  swapon --show
  exit 0
fi

fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo "✓ swap 2G فعال شد"
free -h