import "server-only";
import { after } from "next/server";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { tamAd } from "../veri/demo-kullanicilar";
import { bildirimEpostasi, uygulamaAdresi, type EpostaBildirimi } from "./bildirim-epostasi";
import { epostaGonder, mailpitTasiyicisi } from "./gonderici";

/**
 * Bildirimlerin e-postasını gönderir. Her ileti ayrı denenir; gidemeyen kaydedilir, diğerlerini
 * engellemez. Uygulama içi bildirim zaten yazılmış olduğundan e-posta yardımcı kanaldır.
 */
export async function bildirimleriEpostala(bildirimler: EpostaBildirimi[]) {
  if (!bildirimler.length) return;
  const kisiler = await prismaIstemcisi().kullanici.findMany({
    where: { id: { in: [...new Set(bildirimler.map((b) => b.kullaniciId))] } },
    select: { id: true, eposta: true, unvan: true, ad: true, soyad: true },
  });
  const kisi = new Map(kisiler.map((k) => [k.id, { ad: tamAd(k), eposta: k.eposta }]));
  const adres = uygulamaAdresi();
  const tasiyici = mailpitTasiyicisi();
  for (const b of bildirimler) {
    const k = kisi.get(b.kullaniciId);
    if (!k) continue;
    try {
      await epostaGonder(bildirimEpostasi(k, b, adres), tasiyici);
    } catch (e) {
      console.error(`Bildirim e-postası gönderilemedi (${b.baslik}):`, e);
    }
  }
}

/**
 * Yanıt gönderildikten sonra e-postaları yollar (`after`): SMTP yavaşsa ya da kapalıysa kayıt
 * ve yanıt beklemez. Yalnızca veritabanı işlemi başarıyla bittikten sonra çağrılmalı.
 * Not: `after` en iyi çabadır; sunucu o an kapanırsa e-posta yeniden denenmez.
 */
export function bildirimEpostalariniPlanla(bildirimler: EpostaBildirimi[]) {
  if (!bildirimler.length) return;
  after(() => bildirimleriEpostala(bildirimler).catch((e) => console.error("Bildirim e-postaları:", e)));
}
