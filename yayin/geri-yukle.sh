#!/bin/sh
# Bir yedeği geri yükler: o andan sonraki BÜTÜN kayıtların ve dosyaların yerine yedektekiler geçer.
#   sh yayin/geri-yukle.sh yedekler/staj-TARIH.tar
# Önce şimdiki durumun yedeğini alır (yedekler/onceki-TARIH.tar). Site birkaç dakika kapalı kalır.
set -eu
umask 077
[ -f "${1:-}" ] || { echo "Kullanim: sh yayin/geri-yukle.sh YEDEK_DOSYASI" >&2; exit 1; }
yedek=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
cd "$(dirname "$0")/.."

sql() { docker compose exec -T staj-db psql -U staj_takip -d postgres -v ON_ERROR_STOP=1 -q -c 'SET client_min_messages = warning' "$@"; }
dosyada() { docker compose run --rm --no-deps -T uygulama sh -euc "cd /app/.staj-dosyalari; $1"; }

mkdir -p yedekler
gecici=$(mktemp -d yedekler/.geri-XXXXXX)
durdu=
bitir() {
  kod=$?
  rm -rf "$gecici"
  if [ "$kod" -ne 0 ]; then
    [ "$durdu" = yarim ] || sql -c "DROP DATABASE IF EXISTS staj_takip_geri WITH (FORCE)" > /dev/null 2>&1 || true
    case $durdu in
      '') echo "Geri yukleme yapilmadi; site ve kayitlar oldugu gibi." >&2 ;;
      once) echo "Geri yukleme yapilmadi; kayitlar oldugu gibi, site yeniden aciliyor." >&2
        docker compose start uygulama >&2 || true ;;
      *) echo "Geri yukleme YARIM KALDI, site kapali. Ayni komutu yeniden calistir. Onceki durum: yedekler/onceki-*.tar" >&2 ;;
    esac
  fi
}
trap bitir EXIT
trap 'exit 1' INT TERM

# 1. Yedek sağlam mı?
tar -C "$gecici" -xf "$yedek" veritabani.dump dosyalar.tar ozet.txt
(cd "$gecici" && sha256sum -c ozet.txt > /dev/null) || { echo "Yedek dosyasi bozuk." >&2; exit 1; }

echo "Yuklenecek yedek: $yedek" >&2
echo "Bu yedekten sonra girilen butun kayitlar ve dosyalar siteden kalkar." >&2
printf 'Devam etmek icin GERI YUKLE yaz: ' >&2
IFS= read -r yanit || true
[ "${yanit:-}" = "GERI YUKLE" ] || { echo "Vazgecildi." >&2; exit 1; }

# 2. Yedek ayrı bir veritabanına açılır; bu sırada site çalışmaya devam eder.
sql -c "DROP DATABASE IF EXISTS staj_takip_geri WITH (FORCE)" -c "CREATE DATABASE staj_takip_geri"
docker compose exec -T staj-db pg_restore -U staj_takip -d staj_takip_geri --exit-on-error --single-transaction < "$gecici/veritabani.dump"

# 3. Site durur, şimdiki durum yedeklenir, dosyalar yanına açılır.
durdu=once
docker compose stop uygulama
YEDEK_ADI=onceki sh yayin/yedekle.sh
dosyada 'rm -rf .geri .eski; mkdir .geri .eski; tar -C .geri -xf -' < "$gecici/dosyalar.tar"

# 4. Yer değiştirme.
durdu=yarim
sql -c "DROP DATABASE IF EXISTS staj_takip_eski WITH (FORCE)"
sql --single-transaction -c "ALTER DATABASE staj_takip RENAME TO staj_takip_eski" -c "ALTER DATABASE staj_takip_geri RENAME TO staj_takip"
dosyada 'find . -mindepth 1 -maxdepth 1 ! -name .geri ! -name .eski -exec mv {} .eski/ \;
  find .geri -mindepth 1 -maxdepth 1 -exec mv {} . \;
  rm -rf .geri .eski' < /dev/null
sql -c "DROP DATABASE staj_takip_eski WITH (FORCE)"

# 5. Kapsayıcı baştan kurulur: hazır sayfalar geri yüklenen kayıtlarla yeniden derlenir.
docker compose up -d --force-recreate uygulama
durdu=bitti
echo "Geri yuklendi. Site birkac dakika icinde acilir: docker compose ps"
