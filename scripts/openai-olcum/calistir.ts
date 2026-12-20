import { config } from "dotenv";
import { kaynaklariAl } from "../../src/lib/asistan/kaynaklar";
import { kaynakliYanitlayici, openAIYanitlayici } from "../../src/lib/asistan/openai-yanitlayici";
import { openAIEk1Denetci } from "../../src/lib/denetci/openai-ek1";
import { sahteEk1Denetci } from "../../src/lib/denetci/ornekler";
import { VARSAYILAN_OPENAI_MODELI } from "../../src/lib/sunucu/openai-modeli";
import { asistaniPuanla, ek1Karsilastir } from "./puanla";
import { SORULAR } from "./sorular";

const EK1_KODLARI = ["S00", "S03", "S08"] as const;

function istekleriIzle() {
  const durumlar: (number | null)[] = [];
  const hataKodlari: string[] = [];
  const istek: typeof fetch = async (girdi, ayarlar) => {
    const adres = girdi instanceof Request ? girdi.url : String(girdi);
    if (adres !== "https://api.openai.com/v1/responses") throw new Error("Canlı ölçüm yalnızca OpenAI Responses API adresini kullanır.");
    try {
      const yanit = await fetch(girdi, { ...ayarlar, redirect: "error" });
      durumlar.push(yanit.status);
      if (!yanit.ok) {
        const veri = await yanit.clone().json().catch(() => null) as { error?: { code?: unknown } } | null;
        const kod = veri?.error?.code;
        if (typeof kod === "string" && /^[a-z][a-z0-9_]{0,79}$/u.test(kod)) hataKodlari.push(kod);
      }
      return yanit;
    } catch (e) {
      durumlar.push(null);
      throw e;
    }
  };
  return { durumlar, hataKodlari, istek };
}

async function olc() {
  const kip = process.argv[2];
  if (process.argv.length !== 3 || (kip !== "--yerel" && kip !== "--canli")) {
    throw new Error("Kullanım: npm run olcum:openai -- --yerel veya --canli");
  }
  config({ path: ".env.local", quiet: true });
  const canli = kip === "--canli";
  const anahtar = canli ? process.env.OPENAI_API_KEY?.trim() : undefined;
  if (canli && !anahtar) throw new Error("Canlı ölçüm için OPENAI_API_KEY gerekli.");
  const model = process.env.OPENAI_MODEL?.trim() || VARSAYILAN_OPENAI_MODELI;
  const kaynaklar = await kaynaklariAl();
  const asistanlar = [];
  const belgeler = [];
  let durdu = false;
  const durdur = (durumlar: (number | null)[]) => durumlar.some((d) => d === null || (d >= 400 && d < 500));

  // İlk soru canlı erişimi doğrular. Sonraki küçük gruplarda yalnızca sabit veri seti kullanılır.
  for (let i = 0; i < SORULAR.length && !durdu;) {
    const adim = i === 0 ? 1 : 3;
    const grup = await Promise.all(SORULAR.slice(i, i + adim).map(async ({ id, soru, beklenen }) => {
      const { durumlar, hataKodlari, istek } = istekleriIzle();
      const yanitlayici = anahtar ? openAIYanitlayici(anahtar, model, istek) : kaynakliYanitlayici();
      const yanit = await yanitlayici.yanitla(soru, beklenen.tur === "hesap" ? beklenen.baglam : undefined);
      return { id, ...asistaniPuanla(beklenen, yanit, kaynaklar), durumlar, hataKodlari };
    }));
    asistanlar.push(...grup);
    durdu = grup.some((x) => durdur(x.durumlar)) || (canli && i === 0 && grup[0].durumlar[0] !== 200);
    i += adim;
    if (canli) process.stderr.write(`Asistan: ${asistanlar.length}/${SORULAR.length}\n`);
  }

  for (const kod of EK1_KODLARI) {
    if (durdu) break;
    const { durumlar, hataKodlari, istek } = istekleriIzle();
    const sahte = await sahteEk1Denetci.denetle(kod);
    try {
      const sonuc = anahtar ? await openAIEk1Denetci(anahtar, model, istek).denetle(kod) : sahte;
      belgeler.push({ kod, durumlar, hataKodlari, maddeler: ek1Karsilastir(sahte, sonuc) });
    } catch {
      belgeler.push({ kod, durumlar, hataKodlari, maddeler: null });
    }
    durdu = durdur(durumlar);
    if (canli) process.stderr.write(`EK-1: ${kod}\n`);
  }

  const oran = (basarili: number, toplam: number) => ({ basarili, toplam });
  const puanlanabilen = asistanlar.filter((a) => a.sonuc !== "HATA");
  const beklenenAktarmalar = puanlanabilen.filter((a) => a.beklenen === "aktarma").length;
  const aktarmalar = puanlanabilen.filter((a) => a.aktarildi).length;
  const hakli = puanlanabilen.filter((a) => a.hakliAktarma).length;
  const durumlar = [...asistanlar, ...belgeler].flatMap((x) => x.durumlar);
  const tamamlandi = asistanlar.length === SORULAR.length && belgeler.length === EK1_KODLARI.length
    && !durumlar.some((d) => d === null || d < 200 || d >= 300)
    && asistanlar.every((a) => a.sonuc !== "HATA") && belgeler.every((b) => b.maddeler !== null);
  const rapor = {
    kip: canli ? "canli" : "yerel", model: canli ? model : null, tamamlandi,
    istekler: oran(durumlar.filter((d) => d !== null && d >= 200 && d < 300).length, durumlar.length),
    puanlananSorular: oran(puanlanabilen.length, SORULAR.length),
    dogruYanit: oran(puanlanabilen.filter((a) => a.yanitDogru).length, puanlanabilen.filter((a) => a.yanitDogru !== null).length),
    dogruKaynak: oran(puanlanabilen.filter((a) => a.kaynakDogru).length, puanlanabilen.filter((a) => a.kaynakDogru !== null).length),
    hakliAktarma: { beklenen: oran(hakli, beklenenAktarmalar), gerceklesen: oran(hakli, aktarmalar) },
    kapsamDisi: oran(puanlanabilen.filter((a) => a.kapsamDogru).length, puanlanabilen.filter((a) => a.kapsamDogru !== null).length),
    asistanlar, belgeler,
  };
  console.log(JSON.stringify(rapor, null, 2));
  if (!tamamlandi) process.exitCode = 1;
}

void olc().catch((e: unknown) => {
  // SDK hata içeriği, istek başlıkları veya anahtar günlükte yer almaz.
  if (e instanceof Error && /^(?:Kullanım:|Canlı ölçüm için)/u.test(e.message)) console.error(e.message);
  else console.error("Ölçüm çalıştırılamadı. Yerel kaynak dosyalarını ve yapılandırmayı kontrol et.");
  process.exitCode = 1;
});
