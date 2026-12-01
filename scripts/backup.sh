#!/bin/sh
# Online SQLite backup (safe while the app and worker are running, WAL mode).
# Writes data/backups/app-YYYY-MM-DD_HHMM.db.gz, verifies it, keeps BACKUP_KEEP_DAYS days.
#
#   in the container:  docker compose exec app sh scripts/backup.sh
#   nightly:           the worker runs this at 02:30 (APP_TIMEZONE)
set -eu

DB="${DATABASE_PATH:-/app/data/app.db}"
DIR="${BACKUP_DIR:-$(dirname "$DB")/backups}"
KEEP="${BACKUP_KEEP_DAYS:-14}"

mkdir -p "$DIR"
OUT="$DIR/app-$(date +%Y-%m-%d_%H%M).db"

sqlite3 "$DB" ".backup '$OUT'"
CHECK="$(sqlite3 "$OUT" 'PRAGMA integrity_check;')"
if [ "$CHECK" != "ok" ]; then
  echo "integrity check failed: $CHECK" >&2
  rm -f "$OUT"
  exit 1
fi
gzip -f "$OUT"

# Retention: delete backups older than KEEP days (always keeps the one just made).
find "$DIR" -name 'app-*.db.gz' -type f -mtime +"$KEEP" -delete

echo "$OUT.gz $(du -k "$OUT.gz" | cut -f1)KB"
