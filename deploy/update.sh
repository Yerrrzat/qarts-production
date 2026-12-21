#!/usr/bin/env bash
# Обновить сайт на сервере до версии из GitHub: sudo bash deploy/update.sh
set -euo pipefail
cd "$(dirname "$0")/.."
git pull --ff-only
docker compose up -d --build --wait
docker compose restart app web >/dev/null   # подхватить новые анкеты и Caddyfile
docker image prune -f >/dev/null
echo "Обновлено."
