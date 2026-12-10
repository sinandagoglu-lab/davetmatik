#!/usr/bin/env bash
# Yüklemeye hazır paket: dist/davetmatik-<tarih>.zip
# İçinde: Next.js standalone sunucusu + statik dosyalar + baslat.js + ayarlar.env.ornek
set -euo pipefail
cd "$(dirname "$0")/.."
DAVETMATIK_COMPRESS=0 npm run build
out=dist/davetmatik
rm -rf "$out" && mkdir -p "$out"
cp -r .next/standalone/. "$out/"
mkdir -p "$out/.next" && cp -r .next/static "$out/.next/static"
cp -r public "$out/public"
rm -rf "$out/data"   # geliştirme veritabanı pakete girmesin
cp kurulum/baslat.js kurulum/ayarlar.env.ornek "$out/"
zip_name="dist/davetmatik-$(date +%Y%m%d).zip"
rm -f "$zip_name"
(cd "$out" && zip -qr "../$(basename "$zip_name")" .)
du -sh "$out" "$zip_name"
