#!/bin/sh
# Kapsayıcının açılışı: şema, boşsa ilk veri (ilk-kurulum.ts), (bu görüntüde ilk açılışsa) derleme, sunucu.
set -eu
: "${DATABASE_URL:?}" "${OTURUM_SIRRI:?}"
# Şifresiz deneme girişi kapısız açılmaz: adresi bulan herkes komisyon olarak girebilirdi.
if [ "${DEMO_GIRIS:-}" = acik ] && [ -z "${SITE_SIFRESI:-}" ]; then
  echo "DEMO_GIRIS=acik iken SITE_SIFRESI gerekli." >&2; exit 1
fi

npx prisma migrate deploy
npx tsx prisma/ilk-kurulum.ts
[ -f .next/BUILD_ID ] || npx next build
exec node node_modules/next/dist/bin/next start -H 0.0.0.0 -p 3000
