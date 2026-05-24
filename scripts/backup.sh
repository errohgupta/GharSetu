#!/bin/bash
# GharSetu MongoDB Backup Script
# Run daily via cron: 0 3 * * * /root/scripts/backup.sh >> /root/backups/backup.log 2>&1

BACKUP_DIR="/root/backups/gharsetu"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting backup..."
mongodump --db gharsetu --out "$BACKUP_DIR/$DATE"

if [ $? -eq 0 ]; then
  echo "[$(date)] Backup completed: $BACKUP_DIR/$DATE"
  # Keep last 7 days of backups
  find "$BACKUP_DIR" -maxdepth 1 -mtime +7 -type d -exec rm -rf {} \;
  echo "[$(date)] Old backups cleaned up"
else
  echo "[$(date)] ERROR: Backup failed!"
  exit 1
fi
