# Demo sürümün yayın görüntüsü (bkz. docs/YAYIN.md).
# Derleme burada değil, kapsayıcı ilk açılırken yapılır: önbellekli sayfalar derlemede
# veritabanından okur; veritabanısız derlense ilk ziyaretlerde örnek veri görünürdü.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* && install -d -o node -g node /app
WORKDIR /app
USER node

COPY --chown=node:node package.json package-lock.json prisma.config.ts ./
COPY --chown=node:node prisma ./prisma
RUN npm ci --no-audit --no-fund && npm cache clean --force

COPY --chown=node:node . .
RUN mkdir -p -m 700 .staj-dosyalari

ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
EXPOSE 3000
CMD ["sh", "yayin/baslat.sh"]
