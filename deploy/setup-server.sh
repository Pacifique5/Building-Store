#!/bin/sh
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "Run this script with sudo."
  exit 1
fi

APP_USER="${SUDO_USER:-build-store-admin}"
APP_DIR="/opt/building-store"
REPO_URL="https://github.com/Pacifique5/Building-Store.git"

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git ufw fail2ban unattended-upgrades openssl

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

systemctl enable --now docker
usermod -aG docker "$APP_USER"

if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo "/swapfile none swap sw 0 0" >> /etc/fstab
fi

ufw allow 22/tcp
ufw allow 222/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 60124/udp
ufw --force enable

systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades

mkdir -p "$APP_DIR"
if [ ! -d "$APP_DIR/.git" ]; then
  git clone "$REPO_URL" "$APP_DIR"
else
  git -C "$APP_DIR" fetch origin
  git -C "$APP_DIR" reset --hard origin/main
fi
chown -R "$APP_USER:$APP_USER" "$APP_DIR"

if [ ! -f "$APP_DIR/.env" ]; then
  POSTGRES_PASSWORD="$(openssl rand -hex 24)"
  AUTH_PASSWORD="$(openssl rand -hex 12)"
  JWT_SECRET="$(openssl rand -hex 32)"
  cat > "$APP_DIR/.env" <<EOF
SHOP_HOST=102.202.208.58
FRONTEND_URL=https://102.202.208.58
POSTGRES_PASSWORD=$POSTGRES_PASSWORD
AUTH_USERNAME=owner
AUTH_PASSWORD=$AUTH_PASSWORD
JWT_SECRET=$JWT_SECRET
EOF
  chown "$APP_USER:$APP_USER" "$APP_DIR/.env"
  chmod 600 "$APP_DIR/.env"
  echo "Shop login username: owner"
  echo "Shop login password: $AUTH_PASSWORD"
fi

cd "$APP_DIR"
docker compose up -d --build

echo "Deployment finished. Open https://102.202.208.58"
