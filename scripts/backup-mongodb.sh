#!/usr/bin/env bash
#
# Nightly MongoDB backup for FUTURE XY.
#
#   MONGODB_URI="mongodb+srv://..." BACKUP_DIR=/var/backups/future-xy ./scripts/backup-mongodb.sh
#
# Requires mongodb-database-tools (`mongodump`). The archive is written gzipped;
# keep BACKUP_DIR on encrypted storage and copy it off-server (S3, Backblaze,
# another host). Retention keeps the newest RETENTION_DAYS archives.
#
# Restore (verified procedure, run against a staging database first):
#   mongorestore --uri "$MONGODB_URI" --gzip --archive=future-xy-YYYY-MM-DD.archive.gz --drop
#
# Never run --drop against production without a fresh backup and a second pair of eyes.

set -euo pipefail

: "${MONGODB_URI:?Set MONGODB_URI to the database connection string}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
STAMP="$(date -u +%Y-%m-%d)"
TARGET="${BACKUP_DIR}/future-xy-${STAMP}.archive.gz"

if ! command -v mongodump >/dev/null 2>&1; then
  echo "mongodump not found. Install MongoDB Database Tools first." >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"

echo "[backup] dumping to ${TARGET}"
mongodump --uri "$MONGODB_URI" --gzip --archive="$TARGET"

if [ ! -s "$TARGET" ]; then
  echo "[backup] archive is empty — treating as failure" >&2
  exit 1
fi

sha256sum "$TARGET" > "${TARGET}.sha256"
echo "[backup] wrote $(du -h "$TARGET" | cut -f1) and checksum"

# Copy off-server here, for example:
#   aws s3 cp "$TARGET" "s3://your-bucket/future-xy/${STAMP}.archive.gz" --sse AES256

find "$BACKUP_DIR" -name 'future-xy-*.archive.gz*' -mtime "+${RETENTION_DAYS}" -print -delete

echo "[backup] done. Restore drill reminder: restore into staging monthly and record the result."
