#!/usr/bin/env bash
# Play yükleme anahtarını oluşturur. Parola yalnızca bu bilgisayarda, git'e girmeyen dosyada kalır.
set -euo pipefail
umask 077
cd "$(dirname "$0")"

KEYSTORE=dialwise-upload.keystore
if [[ -e $KEYSTORE || -e keystore.properties ]]; then
  echo "Anahtar zaten var: android/$KEYSTORE. Üzerine yazılmadı."
  exit 1
fi

read -rsp "Yeni parola (en az 8 harf veya rakam): " PASSWORD; echo
read -rsp "Parola (tekrar): " AGAIN; echo
[[ $PASSWORD == "$AGAIN" ]] || { echo "Parolalar aynı değil."; exit 1; }
[[ $PASSWORD =~ ^[A-Za-z0-9]{8,}$ ]] || { echo "En az 8 karakter; yalnızca İngilizce harf ve rakam."; exit 1; }

export PASSWORD
keytool -genkeypair -keystore "$KEYSTORE" -storetype PKCS12 -alias upload \
  -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Dialwise" \
  -storepass:env PASSWORD -keypass:env PASSWORD

printf 'storeFile=%s\nkeyAlias=upload\npassword=%s\n' "$KEYSTORE" "$PASSWORD" > keystore.properties
echo
echo "Hazır. android/$KEYSTORE dosyasını ve parolanı güvenli bir yere yedekle."
