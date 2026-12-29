#!/bin/sh
set -eu
cd /opt/building-store
git fetch origin
git reset --hard origin/main
chmod +x deploy/deploy.sh deploy/setup-server.sh backend/docker-entrypoint.sh
docker compose up -d --build
docker compose ps
