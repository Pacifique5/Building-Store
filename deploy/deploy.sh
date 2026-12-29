#!/bin/sh
set -eu
cd /opt/building-store
git fetch origin
git reset --hard origin/main
docker compose up -d --build
docker compose ps
