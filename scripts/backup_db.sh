#!/bin/bash
set -e

BACKUP_DIR="/var/backups/expense_db"
DATE=$(date +"%Y-%m-%d_%H-%M-%S")
CONTAINER_NAME="expense_db"
DB_USER="${POSTGRES_USER:-expense_user}"
DB_NAME="${POSTGRES_DB:-expense_db}"

mkdir -p "$BACKUP_DIR"

docker exec -t "$CONTAINER_NAME" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_DIR/backup_${DATE}.sql.gz"

# Delete backups older than 7 days
find "$BACKUP_DIR" -type f -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/backup_${DATE}.sql.gz"
