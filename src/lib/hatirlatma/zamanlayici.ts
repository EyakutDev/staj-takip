import "server-only";
import { bildirimleriEpostala } from "../eposta/bildirim-gonderici";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel } from "../veri/zaman";
import { sonGunHatirlatmalariniYaz } from "./son-gun";

const SAAT = 60 * 60 * 1000;
const kuresel = globalThis as typeof globalThis & { stajHatirlatma?: NodeJS.Timeout };

async function calistir() {
  try {
    const yeni = await sonGunHatirlatmalariniYaz(prismaIstemcisi(), simdiYerel());
    await bildirimleriEpostala(yeni);
  } catch (e) {
    // Veritabanı kapalı olabilir; sunucuyu durdurmaz, bir sonraki saatte yeniden denenir.
    console.error("Son gün hatırlatmaları:", e);
  }
}

/** Sunucu açılınca ve sonra her saat hatırlatmalara bakar. Süreç başına bir zamanlayıcı kurar. */
export function hatirlatmalariBaslat() {
  clearInterval(kuresel.stajHatirlatma);
  kuresel.stajHatirlatma = setInterval(calistir, SAAT);
  kuresel.stajHatirlatma.unref();
  void calistir();
}
