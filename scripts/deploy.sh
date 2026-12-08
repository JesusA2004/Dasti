#!/usr/bin/env bash
# Actualiza el sitio en el VPS con lo último de main.
#
#   bash scripts/deploy.sh
#
# 1. Enciende el modo mantenimiento (web + API).
# 2. Trae los cambios de GitHub (main).
# 3. Instala dependencias y compila la web (dist/ con SEO por página y sitemap).
# 4. Actualiza la API de Laravel (dependencias, migraciones y cachés).
# 5. Apaga el modo mantenimiento.
# Si algo falla, el sitio se queda en mantenimiento y el error se ve en pantalla:
# corrígelo y vuelve a correr el script, o apágalo con `bash scripts/mantenimiento.sh off`.
set -euo pipefail
cd "$(dirname "$0")/.."

paso() { printf '\n\033[1m→ %s\033[0m\n' "$1"; }

paso "Encendiendo mantenimiento"
bash scripts/mantenimiento.sh on

paso "Trayendo cambios de GitHub (main)"
git fetch origin main
git checkout main
git pull --ff-only origin main

paso "Compilando la web"
npm ci --no-audit --no-fund
npm run build

if [ -f api/artisan ]; then
  paso "Actualizando la API (Laravel)"
  cd api
  composer install --no-dev --optimize-autoloader --no-interaction
  php artisan migrate --force
  php artisan config:cache
  php artisan route:cache
  php artisan view:cache || true
  cd ..
fi

paso "Apagando mantenimiento"
bash scripts/mantenimiento.sh off

printf '\n\033[1mListo:\033[0m %s\n' "$(git log --oneline -1)"
