#!/bin/bash
# Hace las publicaciones y las copia al sitio donde está alojada la tienda, para que
# las redes puedan tomarlas de ahí (https://…/redes/archivo.mp4).
#
#   bash redes/estudio/al-sitio.sh /ruta/del/sitio            todas
#   bash redes/estudio/al-sitio.sh /ruta/del/sitio 04 12      solo la 04 y la 12
#
# Tarda unos 45 segundos por video. Al terminar escribe LISTO; falta subir el sitio y
# desplegarlo con las herramientas del alojamiento.
set -e
sitio="$(cd "$1" && pwd)"; shift
cd "$(dirname "$0")/../.."
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
node redes/estudio/hacer.js "$@"
mkdir -p "$sitio/app/public/redes"
cp redes/salida/* "$sitio/app/public/redes/"
cd "$sitio"
git add app/public/redes
git diff --cached --quiet || git commit -q -m "Publicaciones para las redes"
git log --oneline -1
echo LISTO
