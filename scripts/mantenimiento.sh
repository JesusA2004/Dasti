#!/usr/bin/env bash
# Modo mantenimiento de todo el sitio (como `php artisan down`, pero también para la web).
#
#   bash scripts/mantenimiento.sh on    # muestra «Volvemos pronto» (503) y apaga la API
#   bash scripts/mantenimiento.sh off   # vuelve a la normalidad
#   bash scripts/mantenimiento.sh       # dice si está encendido
#
# La web (dist/) mira el archivo .mantenimiento de la raíz del proyecto (ver public/.htaccess).
# La API de Laravel usa su propio `php artisan down/up`.
set -euo pipefail
cd "$(dirname "$0")/.."

case "${1:-estado}" in
  on)
    touch .mantenimiento
    if [ -f api/artisan ]; then (cd api && php artisan down --retry=60 >/dev/null) || true; fi
    echo "Mantenimiento ENCENDIDO: el sitio muestra «Volvemos pronto»."
    ;;
  off)
    rm -f .mantenimiento
    if [ -f api/artisan ]; then (cd api && php artisan up >/dev/null) || true; fi
    echo "Mantenimiento APAGADO: el sitio está en línea."
    ;;
  *)
    if [ -f .mantenimiento ]; then echo "Mantenimiento: ENCENDIDO"; else echo "Mantenimiento: apagado"; fi
    ;;
esac
