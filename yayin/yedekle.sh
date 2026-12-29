#!/bin/sh
# Veritabanının ve yüklenen dosyaların yedeğini tek dosyada alır; site açık kalır.
#   sh yayin/yedekle.sh [klasör]      (klasör verilmezse: yedekler/)
# En yeni 14 yedek kalır (SAKLA=30 ile değişir). Yedek kişisel veri içerir, .env'i içermez.
set -eu
umask 077
cd "$(dirname "$0")/.."

klasor=${1:-yedekler}
on=${YEDEK_ADI:-staj}
sakla=${SAKLA:-14}
case $sakla in '' | *[!0-9]* | 0) echo "SAKLA 1 ya da daha buyuk bir sayi olmali." >&2; exit 1 ;; esac

mkdir -p "$klasor"
gecici=$(mktemp -d "$klasor/.hazirlaniyor-XXXXXX")
trap 'rm -rf "$gecici"' EXIT
trap 'exit 1' INT TERM

# Önce veritabanı, sonra dosyalar: bu arada yüklenen dosya en fazla fazladan yedeklenir, eksik kalmaz.
docker compose exec -T staj-db pg_dump -U staj_takip -d staj_takip -Fc > "$gecici/veritabani.dump"
docker compose run --rm --no-deps -T uygulama tar -C /app/.staj-dosyalari -cf - . > "$gecici/dosyalar.tar"

# İkisi de baştan sona okunabiliyor mu?
docker compose exec -T staj-db pg_restore -f /dev/null < "$gecici/veritabani.dump"
tar -tf "$gecici/dosyalar.tar" > /dev/null
(cd "$gecici" && sha256sum veritabani.dump dosyalar.tar > ozet.txt)

ad=$on-$(date +%Y%m%d-%H%M%S).tar
tar -C "$gecici" -cf "$gecici/$ad" veritabani.dump dosyalar.tar ozet.txt
mv "$gecici/$ad" "$klasor/$ad"
echo "Yedek alindi: $klasor/$ad"

# Yalnızca bu betiğin kendi adlandırdığı düzenli yedeklerin eskileri silinir.
if [ "$on" = staj ]; then
  ls -1 "$klasor" | grep -E '^staj-[0-9]{8}-[0-9]{6}\.tar$' | sort -r | tail -n "+$((sakla + 1))" |
    while IFS= read -r eski; do rm -f "$klasor/$eski"; echo "Eski yedek silindi: $eski"; done
fi
