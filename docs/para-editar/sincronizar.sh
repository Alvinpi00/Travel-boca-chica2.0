#!/usr/bin/env bash
# Copia los archivos editados desde esta carpeta hacia el proyecto real.
# Uso: bash docs/para-editar/sincronizar.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ORIGEN="$ROOT/docs/para-editar/archivos"

cp -R "$ORIGEN/." "$ROOT/"

echo "Archivos sincronizados desde $ORIGEN hacia $ROOT"
echo "Ahora ejecuta: npx tsc --noEmit && npm run build && npm test"
