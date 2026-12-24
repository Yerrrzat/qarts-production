#!/usr/bin/env bash
# Установка на чистый VPS с Ubuntu 24.04. Запускать из папки проекта:
#   sudo bash deploy/setup.sh mydomain.kz      — с доменом и HTTPS
#   sudo bash deploy/setup.sh                  — пока без домена, сайт откроется по IP
# Повторный запуск безопасен: пароль и данные сохраняются, можно так сменить адрес.
set -euo pipefail
cd "$(dirname "$0")/.."
domain="${1:-}"
[ "$(id -u)" = 0 ] || { echo "Запустите через sudo."; exit 1; }
if [ -n "$domain" ] && ! [[ "$domain" =~ ^([a-z0-9-]+\.)+[a-z]{2,}$ ]]; then echo "Домен указывайте без https:// и www, например mydomain.kz"; exit 1; fi

if ! docker compose version >/dev/null 2>&1; then
  echo "→ Ставлю Docker"
  apt-get update -q && apt-get install -yq docker.io docker-compose-v2
fi
[ -f .env ] || { cp .env.example .env; chmod 600 .env; }
put() { local v="${2//|/\\|}"; sed -i "s|^$1=.*|$1=$v|" .env; }
grep -q '^ADMIN_PASSWORD=.' .env || put ADMIN_PASSWORD "$(head -c 200 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 20)"
if [ -n "$domain" ]; then put SITE_ADDRESS "$domain, www.$domain"; put SITE_URL "https://$domain"; else put SITE_ADDRESS ":80"; put SITE_URL ""; fi
put WEB_MEMORY "$(awk '/MemTotal/ {m=int($2/1024*0.4); print (m<350 ? 350 : m)}' /proc/meminfo)MiB"   # веб-серверу до 40% памяти

# BBR: быстрее отдаёт файлы, когда в сети провайдера теряются пакеты
if modprobe tcp_bbr 2>/dev/null; then
  echo tcp_bbr > /etc/modules-load.d/bbr.conf
  printf 'net.core.default_qdisc=fq\nnet.ipv4.tcp_congestion_control=bbr\n' > /etc/sysctl.d/90-bbr.conf
  sysctl -q -p /etc/sysctl.d/90-bbr.conf || true
fi

echo "→ Запускаю сайт"
docker compose up -d --build --wait
docker compose restart web >/dev/null
echo
if [ -n "$domain" ]; then echo "Готово: https://$domain (сертификат появится в течение минуты, если домен уже указывает на этот сервер)"
else echo "Готово: сайт открывается по IP этого сервера, http://IP"; fi
echo "Пароль администратора лежит в файле .env, строка ADMIN_PASSWORD."
