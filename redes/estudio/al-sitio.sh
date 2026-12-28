#!/bin/bash
# Hace las publicaciones y las copia al sitio donde está alojada la tienda, para que
# las redes puedan tomarlas de ahí (https://…/redes/archivo.mp4).
#
#   bash redes/estudio/al-sitio.sh /ruta/del/sitio            todas
#   bash redes/estudio/al-sitio.sh /ruta/del/sitio 04 12      solo la 04 y la 12
#
# Tarda unos 45 segundos por video. Al terminar escribe LISTO y lo que falta: subir el sitio,
# desplegarlo con las herramientas del alojamiento y anotar las piezas como hechas.
set -e
[ -d "${1:-}/app/public" ] || { echo "ERROR: «${1:-}» no es la carpeta del sitio (debe tener app/public)" >&2; exit 1; }
sitio="$(cd "$1" && pwd)"; shift
cd "$(dirname "$0")/../.."
export NODE_PATH="${NODE_PATH:-$(npm root -g)}" SALIDA="$(mktemp -d)"   # carpeta nueva: solo se copia lo que se hizo ahora
trap 'rm -rf "$SALIDA"' EXIT
node redes/estudio/hacer.js "$@"
mkdir -p "$sitio/app/public/redes"
cp "$SALIDA"/* "$sitio/app/public/redes/"
cd "$sitio"
git add app/public/redes
git diff --cached --quiet -- app/public/redes || git commit -q -m "Publicaciones para las redes" -- app/public/redes
git log --oneline -1
echo LISTO
echo "Falta: subir el sitio y desplegarlo; después, en el repositorio de la tienda,"
echo "  node redes/estudio/hacer.js --hechas $*     y guardar redes/hechas.json"
