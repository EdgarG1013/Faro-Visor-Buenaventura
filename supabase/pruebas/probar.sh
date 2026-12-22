#!/usr/bin/env bash
# Prueba las migraciones y las políticas RLS en un PostgreSQL local desechable
# (nunca contra Supabase). Requiere PostgreSQL 15+ con psql, initdb y pg_ctl.
# Uso: bash supabase/pruebas/probar.sh
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
PUERTO="${PUERTO:-54329}"
initdb -D "$TMP/datos" -U postgres -A trust -E UTF8 --locale=C >/dev/null
pg_ctl -D "$TMP/datos" -o "-p $PUERTO -c listen_addresses=localhost" -l "$TMP/log.txt" -w start >/dev/null
trap 'pg_ctl -D "$TMP/datos" -m fast stop >/dev/null; rm -rf "$TMP"' EXIT
PSQL=(psql -h localhost -p "$PUERTO" -U postgres -v ON_ERROR_STOP=1 -q)
"${PSQL[@]}" -c "create database faro"
for f in 00_supabase_simulado.sql 01_esquema_actual.sql 02_datos.sql; do "${PSQL[@]}" -d faro -f "$DIR/$f"; done
for vuelta in 1 2; do
  for f in "$DIR"/../migrations/*.sql; do "${PSQL[@]}" -d faro -1 -f "$f" >/dev/null 2>&1 || { echo "Error aplicando $(basename "$f")"; exit 1; }; done
  SALIDA=$("${PSQL[@]}" -d faro -f "$DIR/03_pruebas.sql" 2>&1)
  echo "Migraciones aplicadas $vuelta vez/veces: $(grep -cE 'OK +\|' <<<"$SALIDA") pruebas bien, $(grep -cE 'FALLA' <<<"$SALIDA") fallas"
  grep -E 'FALLA' <<<"$SALIDA" || true
done
