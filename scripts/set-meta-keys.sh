#!/bin/sh
# Meta (Instagram, Unified login) anahtarlarini gizli girdiyle .env dosyasina ekler. Degerler ekrana yazilmaz.
# Kullanim: sh scripts/set-meta-keys.sh   (APP_DIR ile baska klasor verilebilir)
APP_DIR="${APP_DIR:-$HOME/perseus-isletme}"
cd "$APP_DIR" || { echo "Klasor yok: $APP_DIR"; exit 1; }
[ -f .env ] || { echo ".env bulunamadi"; exit 1; }

ask() {
  printf '%s (gorunmez), Enter: ' "$1" >&2
  stty -echo; read -r V; stty echo; echo >&2
  printf '%s' "$V" | tr -d ' \t\r"'"'"
}
setkey() {
  [ -z "$2" ] && { echo "$1 bos, iptal." >&2; exit 1; }
  sed -i "/^$1=/d" .env
  printf '%s=%s\n' "$1" "$2" >> .env
}

APP_ID=$(ask INSTAGRAM_APP_ID)
APP_SECRET=$(ask INSTAGRAM_APP_SECRET)
CONFIG_ID=$(ask INSTAGRAM_CONFIG_ID)
printf 'INSTAGRAM_VERIFY_TOKEN bos birakilirsa otomatik uretilir. ' >&2
VT=$(ask INSTAGRAM_VERIFY_TOKEN)
[ -z "$VT" ] && VT=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')

setkey INSTAGRAM_APP_ID "$APP_ID"
setkey INSTAGRAM_APP_SECRET "$APP_SECRET"
setkey INSTAGRAM_CONFIG_ID "$CONFIG_ID"
setkey INSTAGRAM_VERIFY_TOKEN "$VT"
chmod 600 .env
echo "Eklendi: INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET, INSTAGRAM_CONFIG_ID, INSTAGRAM_VERIFY_TOKEN"
echo "Uygulamayi yeniden baslatmak icin: docker compose -f compose.vps.yml up -d app"
