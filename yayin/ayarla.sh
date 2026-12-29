#!/bin/sh
# Yayının gizli değerlerini .env dosyasına yazar. Kapı şifresini sorar (ekranda görünmez; deneme
# hesapları kapalıysa boş bırakılabilir, o zaman ziyaretçi doğrudan giriş ekranını görür),
# diğerlerini rastgele üretir. Yeniden çalıştırınca yalnızca kapı şifresi değişir.
#   sh yayin/ayarla.sh [site adresi] [Caddy ağının adı] [acik|kapali]
# Sonuncusu deneme hesaplarıdır: acik = sunum (örnek öğrenciler), kapali = gerçek kullanım.
set -eu
umask 077
cd "$(dirname "$0")/.."

al() { [ -f .env ] && sed -n "s/^$1=//p" .env | tail -n 1 | sed "s/^'//;s/'\$//" || true; }
uret() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }

trap 'stty echo 2>/dev/null || true' EXIT INT TERM
sor() { printf '%s: ' "$1" >&2; stty -echo 2>/dev/null || true; IFS= read -r yanit; stty echo 2>/dev/null || true; echo >&2; }

demo=${3:-$(al DEMO_GIRIS)}
case ${demo:=acik} in acik | kapali) ;; *) echo "Son deger acik ya da kapali olmali." >&2; exit 1 ;; esac
sor "Kapi sifresi (en az 10 karakter; bos: kapi yok)"; sifre=$yanit
sor "Tekrar"; [ "$sifre" = "$yanit" ] || { echo "Sifreler ayni degil." >&2; exit 1; }
if [ -z "$sifre" ]; then
  [ "$demo" = kapali ] || { echo "Deneme hesaplari acikken kapi sifresi gerekli." >&2; exit 1; }
elif [ "${#sifre}" -lt 10 ]; then echo "En az 10 karakter olmali." >&2; exit 1; fi
case $sifre in *"'"* | *\\*) echo "Tek tirnak ve ters bolu kullanma." >&2; exit 1 ;; esac

adres=${1:-$(al UYGULAMA_ADRESI)}
ag=${2:-$(al CADDY_AGI)}
db=$(al DB_SIFRESI); sir=$(al OTURUM_SIRRI); port=$(al YEREL_PORT)
{
  echo "DB_SIFRESI=${db:-$(uret)}"
  echo "OTURUM_SIRRI=${sir:-$(uret)}"
  echo "SITE_SIFRESI='$sifre'"
  echo "UYGULAMA_ADRESI=${adres:-http://localhost:3100}"
  echo "YEREL_PORT=${port:-3100}"
  echo "DEMO_GIRIS=$demo"
  if [ -n "$ag" ]; then
    echo "CADDY_AGI=$ag"
    echo "COMPOSE_FILE=compose.yaml:yayin/compose.sunucu.yaml"
  fi
} > .env.yeni
mv .env.yeni .env
echo "Kaydedildi: .env (yalnizca sen okuyabilirsin). Uygulamak icin: docker compose up -d --build" >&2
