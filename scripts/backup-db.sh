#!/bin/sh
# Perseus İşletme veritabanı yedeği: pg_dump → gzip, son 14 yedek tutulur.
# Kullanım: sh scripts/backup-db.sh   (cron: 0 4 * * * sh ~/perseus-isletme/scripts/backup-db.sh)
set -eu

DB_CONTAINER="${DB_CONTAINER:-perseus-isletme-db-1}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/perseus-isletme-backups}"
KEEP="${KEEP:-14}"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

FILE="$BACKUP_DIR/isletme-$(date +%Y%m%d-%H%M%S).sql.gz"
TMP="$FILE.part"

# Parola konteynerin kendi ortamından okunur, dışarı yazılmaz.
docker exec "$DB_CONTAINER" pg_dump -U isletme -d isletme --no-owner | gzip > "$TMP"

# Boş ya da bozuk dosyayı saklama.
if [ ! -s "$TMP" ] || ! gzip -t "$TMP"; then
  rm -f "$TMP"
  echo "Yedek başarısız: dosya boş veya bozuk" >&2
  exit 1
fi

mv "$TMP" "$FILE"
chmod 600 "$FILE"

# Eski yedekleri temizle (en yeni $KEEP kalır).
ls -1t "$BACKUP_DIR"/isletme-*.sql.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | while read -r old; do
  rm -f "$old"
done

echo "Yedek alındı: $FILE ($(du -h "$FILE" | cut -f1))"
