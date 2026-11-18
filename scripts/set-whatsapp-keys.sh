#!/bin/sh
# WhatsApp (Meta) anahtarlarini gizli girdiyle .env dosyasina ekler. Degerler ekrana yazilmaz.
# Kullanim: sh scripts/set-whatsapp-keys.sh   (APP_DIR ile baska klasor verilebilir)
APP_DIR="${APP_DIR:-$HOME/perseus-isletme}"
cd "$APP_DIR" || { echo "Klasor yok: $APP_DIR"; exit 1; }
[ -f .env ] || { echo ".env bulunamadi"; exit 1; }

ask() {
  printf '%s (gorunmez), Enter: ' "$1" >&2
  stty -echo; read -r V; stty echo; echo >&2
  printf '%s' "$V" | tr -d ' \t\r"'"'"
}
setkey() {
  sed -i "/^$1=/d" .env
  printf '%s=%s\n' "$1" "$2" >> .env
}

SECRET=$(ask WHATSAPP_APP_SECRET)
[ -z "$SECRET" ] && { echo "WHATSAPP_APP_SECRET bos, iptal."; exit 1; }
echo "WHATSAPP_VERIFY_TOKEN bos birakilirsa otomatik uretilir; Meta'daki webhook ekranina ayni degeri yazmaniz gerekir." >&2
VT=$(ask WHATSAPP_VERIFY_TOKEN)
GENERATED=0
if [ -z "$VT" ]; then
  VT=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n'); GENERATED=1
fi

setkey WHATSAPP_APP_SECRET "$SECRET"
setkey WHATSAPP_VERIFY_TOKEN "$VT"
chmod 600 .env
echo "Eklendi: WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN"
if [ "$GENERATED" = 1 ]; then
  echo "Verify token otomatik uretildi. Meta'ya yapistirmak icin gormek isterseniz:"
  echo "  grep ^WHATSAPP_VERIFY_TOKEN= $APP_DIR/.env"
fi
echo "Uygulamayi yeniden baslatin: cd $APP_DIR && docker compose -f compose.vps.yml up -d app"
