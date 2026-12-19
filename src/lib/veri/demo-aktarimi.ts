import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { STAJ_KURALLARI, tatilTakvimi, tatilTakvimiBiliniyorMu } from "../config/staj-kurallari";
import type { Basvuru, Ogrenci } from "../domain/types";
import { basvurular, eskiKararlar, ogrenciBildirimleri, sigortaGecmisi, soruGruplari } from "../mock-data";
import { DEMO_OGRENCI_ID } from "./sahte-depo";
import { zamanaCevir } from "./zaman";

const BOLUM_ID = "bolum-bm";
const UNVANLAR = ["Prof. Dr.", "Doç. Dr.", "Dr. Öğr. Üyesi", "Öğr. Gör."];

/** "Doç. Dr. B. Şahin" → { unvan: "Doç. Dr.", ad: "B.", soyad: "Şahin" } */
export function kisiAdiniAyir(tamAd: string) {
  const unvan = UNVANLAR.find((u) => tamAd.startsWith(`${u} `));
  const parcalar = (unvan ? tamAd.slice(unvan.length) : tamAd).trim().split(/\s+/);
  const soyad = parcalar.pop() ?? "";
  return { unvan: unvan ?? null, ad: parcalar.join(" "), soyad };
}

/** Sentetik yetkili hesapları. Giriş adımında demo hesapları olarak kullanılacak. */
const YETKILILER = [
  { id: "kom-1", eposta: "h.gunes@ornek.edu.tr", tamAd: "Doç. Dr. H. Güneş", rol: "KOMISYON" },
  { id: "buro-1", eposta: STAJ_KURALLARI.stajBurosuEposta, tamAd: "Staj Bürosu", rol: "BURO" },
] as const;

const ASCII: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const epostaParcasi = (metin: string) =>
  metin.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (h) => ASCII[h]).replace(/[^a-z0-9]/g, "");

function danismanlar(ogrenciler: Ogrenci[]) {
  const adlar = [...new Set(ogrenciler.map((o) => o.danisman))];
  return adlar.map((tamAd, i) => {
    const kisi = kisiAdiniAyir(tamAd);
    return { id: `dan-${i + 1}`, tamAd, ...kisi, eposta: `${epostaParcasi(kisi.ad)}.${epostaParcasi(kisi.soyad)}@ornek.edu.tr` };
  });
}

function basvuruKaydi(b: Basvuru, firmaId: string, olusturulma: Date): Prisma.BasvuruCreateInput {
  return {
    id: b.id,
    ogrenci: { connect: { id: b.ogrenci.id } },
    bolum: { connect: { id: BOLUM_ID } },
    firma: { connect: { id: firmaId } },
    donem: b.donem,
    baslangic: zamanaCevir(b.baslangic),
    bitis: zamanaCevir(b.bitis),
    ucretli: b.ucretli,
    durum: b.durum,
    ek1: b.ek1 as Prisma.InputJsonValue | undefined,
    ogrenciAciklamasi: b.ogrenciAciklamasi,
    olusturulma,
    guncellenme: zamanaCevir(b.guncellenme),
    belgeler: {
      create: b.belgeler.map((belge, sira) => ({
        id: belge.id,
        sira,
        tur: belge.tur,
        durum: belge.durum,
        komisyonNotu: belge.komisyonNotu,
        degisiklikler: belge.degisiklikler as Prisma.InputJsonValue | undefined,
        surumler: {
          create: belge.surumler.map((v) => ({
            surum: v.surum, dosyaAdi: v.dosyaAdi, sayfaSayisi: v.sayfaSayisi, yuklenme: zamanaCevir(v.yuklenmeTarihi),
          })),
        },
        kontroller: {
          create: belge.kontroller.map((k, i) => ({
            sira: i, kod: k.id, baslik: k.baslik, sonuc: k.sonuc, aciklama: k.aciklama, kaynak: k.kaynak,
          })),
        },
      })),
    },
    gecmis: {
      create: b.gecmis.map((g, sira) => ({ yapan: g.kullanici, islem: g.islem, detay: g.detay, tarih: zamanaCevir(g.tarih), sira })),
    },
  };
}

/**
 * Veritabanındaki demo verisini silip `mock-data.ts`'deki sentetik veriyle yeniden yazar.
 * Yalnızca bu uygulamanın kendi veritabanında (staj_takip) çalıştırılır; tek işlemdir,
 * yarıda kalırsa hiçbir şey değişmez.
 */
export async function demoVerisiniYaz(db: PrismaClient) {
  const ogrenciler = [...new Map(basvurular.map((b) => [b.ogrenci.id, b.ogrenci])).values()];
  const danisman = danismanlar(ogrenciler);
  const ogrenciAdindan = new Map(ogrenciler.map((o) => [`${o.ad} ${o.soyad}`, o.id]));
  const firmalar = [...new Map(basvurular.map((b) => [b.firma, b.firmaSehir])).entries()]
    .map(([ad, sehir], i) => ({ id: `firma-${i + 1}`, ad, sehir }));
  const firmaKimligi = new Map(firmalar.map((f) => [f.ad, f.id]));
  // Başvurular demo verisindeki sırayla listelensin diye oluşturulma anları sıralı verilir.
  const SIRA_BASI = Date.UTC(2026, 0, 1);

  await db.$transaction(async (tx) => {
    await tx.ogrenciSorusu.deleteMany();
    await tx.soruGrubu.deleteMany();
    await tx.bildirim.deleteMany();
    await tx.islemKaydi.deleteMany();
    await tx.basvuru.deleteMany();
    await tx.sigortaGonderimi.deleteMany();
    await tx.firma.deleteMany();
    await tx.kullanici.deleteMany();
    await tx.tatil.deleteMany();
    await tx.bolum.deleteMany();

    const { bolum, fakulte, ...kurallar } = STAJ_KURALLARI;
    await tx.bolum.create({ data: { id: BOLUM_ID, ad: bolum, fakulte, kurallar } });
    await tx.tatil.createMany({
      data: [2023, 2024, 2025, 2026, 2027].filter(tatilTakvimiBiliniyorMu).flatMap((yil) =>
        [...tatilTakvimi(yil)].map(([tarih, ad]) => ({ bolumId: BOLUM_ID, tarih: zamanaCevir(tarih), ad }))),
    });

    await tx.kullanici.createMany({
      data: [
        ...YETKILILER.map(({ id, eposta, tamAd, rol }) => ({ id, eposta, rol, bolumId: BOLUM_ID, ...kisiAdiniAyir(tamAd) })),
        ...danisman.map(({ id, eposta, unvan, ad, soyad }) => ({ id, eposta, unvan, ad, soyad, rol: "DANISMAN" as const, bolumId: BOLUM_ID })),
      ],
    });
    await tx.kullanici.createMany({
      data: ogrenciler.map((o) => ({
        id: o.id, eposta: o.eposta, ad: o.ad, soyad: o.soyad, rol: "OGRENCI" as const, numara: o.numara, telefon: o.telefon,
        bolumId: BOLUM_ID, danismanId: danisman.find((d) => d.tamAd === o.danisman)?.id,
      })),
    });

    await tx.firma.createMany({ data: firmalar });
    for (const [i, b] of basvurular.entries()) {
      await tx.basvuru.create({ data: basvuruKaydi(b, firmaKimligi.get(b.firma)!, new Date(SIRA_BASI + i * 1000)) });
    }

    await tx.islemKaydi.createMany({
      data: eskiKararlar.map((k, sira) => ({ yapan: "Komisyon", islem: k.islem, tarih: zamanaCevir(k.tarih), sira })),
    });
    await tx.sigortaGonderimi.createMany({
      data: sigortaGecmisi.map((g) => ({ ...g, tarih: zamanaCevir(g.tarih) })),
    });
    await tx.bildirim.createMany({
      data: ogrenciBildirimleri.map((n) => ({ ...n, kullaniciId: DEMO_OGRENCI_ID, tarih: zamanaCevir(n.tarih) })),
    });

    for (const [sira, g] of soruGruplari.entries()) {
      const { neden, ...aktarma } = g.aktarma ?? {};
      const { durum, ...yanit } = g.yanit ?? {};
      await tx.soruGrubu.create({
        data: {
          id: g.id, sira, baslik: g.baslik, ogrenciSayisi: g.ogrenciSayisi, kapsam: g.kapsam,
          aktarmaNedeni: neden, aktarma: g.aktarma ? (aktarma as Prisma.InputJsonValue) : undefined,
          yanitDurumu: durum, yanit: g.yanit ? (yanit as Prisma.InputJsonValue) : undefined,
          sorular: {
            create: g.sorular.map((s, i) => ({
              id: s.id, sira: i, ogrenciAdi: s.ogrenci, ogrenciId: ogrenciAdindan.get(s.ogrenci), metin: s.metin, tarih: zamanaCevir(s.tarih),
            })),
          },
        },
      });
    }
  }, { timeout: 30_000 });

  return { basvuru: basvurular.length, ogrenci: ogrenciler.length, firma: firmalar.length, soruGrubu: soruGruplari.length };
}
