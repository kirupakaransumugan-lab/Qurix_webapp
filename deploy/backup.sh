#!/usr/bin/env bash
# Backs up the database every night, and copies new uploaded files to S3.
# Runs as root from /etc/cron.d/qurix-backup. Try it by hand: sudo BUCKET=your-bucket bash /opt/qurix/deploy/backup.sh
set -euo pipefail
umask 077   # backups hold customers' details: only root can read them

ENV_FILE=/opt/qurix/backend/.env
UPLOADS=/opt/qurix/backend/uploads
DEST=/var/backups/qurix
BUCKET=${BUCKET:-}   # set in /etc/cron.d/qurix-backup; empty = this server only

# The same database the shop uses, read from its settings (only the name, never the password)
DB_NAME=$(grep -E '^DB_NAME=' "$ENV_FILE" | cut -d= -f2- | tr -d "\"' \r")
stamp=$(date +%F)
mkdir -p "$DEST"

# root logs in to MySQL through the server itself, so no password is needed here.
# --single-transaction: a complete, consistent copy while the shop keeps working.
mysqldump --single-transaction --routines --triggers "$DB_NAME" | gzip > "$DEST/db-$stamp.sql.gz"
echo "Saved $DEST/db-$stamp.sql.gz"

if [ -n "$BUCKET" ]; then
  aws s3 cp --only-show-errors "$DEST/db-$stamp.sql.gz" "s3://$BUCKET/db/db-$stamp.sql.gz"
  # Uploaded files never change, so only new ones are sent. No --delete: a lost file stays in S3.
  aws s3 sync --only-show-errors "$UPLOADS" "s3://$BUCKET/uploads/"
  echo "Copied to s3://$BUCKET"
fi

# Keep 14 nights here, enough to undo a mistake found a week later. S3 keeps every night.
find "$DEST" -name 'db-*.sql.gz' -mtime +13 -delete
