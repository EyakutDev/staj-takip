import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import type { Ek1Okuma } from "../domain/denetim";
import type { Ek1Karsilastirma } from "../ek1-pdf/alanlar";
import { firmaKaydiniBirlestir } from "../domain/firmalar";
import type { AlanDegisikligi, Basvuru, Ogrenci, SoruGrubu, SoruYaniti } from "../domain/types";
import type { VeriDeposu } from "./depo";
import { oturumKullanicisi, tamAd } from "./demo-kullanicilar";
import { gunYaz, zamanYaz } from "./zaman";

const BASVURU_ICERIGI = {
  ogrenci: { include: { danisman: true } },
  firma: true,
  belgeler: {
    orderBy: { sira: "asc" },
    include: { surumler: { orderBy: { surum: "asc" } }, kontroller: { orderBy: { sira: "asc" } } },
  },
  gecmis: { orderBy: [{ tarih: "asc" }, { sira: "asc" }] },
} satisfies Prisma.BasvuruInclude;

type BasvuruSatiri = Prisma.BasvuruGetPayload<{ include: typeof BASVURU_ICERIGI }>;
type OgrenciSatiri = BasvuruSatiri["ogrenci"];
function ogrenciyeCevir(k: OgrenciSatiri): Ogrenci {
  return {
    id: k.id, ad: k.ad, soyad: k.soyad, numara: k.numara ?? "", eposta: k.eposta,
    telefon: k.telefon ?? "", danisman: k.danisman ? tamAd(k.danisman) : "", danismanId: k.danismanId ?? "",
  };
}
/** Boş (null) alanları domain tiplerindeki gibi hiç yazmaz. */
const varsa = <K extends string, V>(anahtar: K, deger: V | null | undefined) =>
  (deger === null || deger === undefined ? {} : { [anahtar]: deger }) as Partial<Record<K, V>>;


export function basvuruyaCevir(s: BasvuruSatiri): Basvuru {
  return {
    id: s.id,
    ogrenci: ogrenciyeCevir(s.ogrenci),
    donem: s.donem,
    firma: s.firma.ad,
    firmaSehir: s.firma.sehir,
    baslangic: gunYaz(s.baslangic),
    bitis: gunYaz(s.bitis),
    ucretli: s.ucretli,
    durum: s.durum,
    ...varsa("ek1", s.ek1 as Ek1Okuma | null),
    ...varsa("ogrenciAciklamasi", s.ogrenciAciklamasi),
    ...varsa("cumartesi", s.cumartesi),
    ...varsa("notGirildi", s.notGirildi && zamanYaz(s.notGirildi)),
    belgeler: s.belgeler.map((b) => ({
      id: b.id,
      tur: b.tur,
      durum: b.durum,
      surumler: b.surumler.map((v) => ({
        surum: v.surum,
        dosyaAdi: v.dosyaAdi,
        yuklenmeTarihi: zamanYaz(v.yuklenme),
        sayfaSayisi: v.sayfaSayisi,
        ...varsa("dosyaVarMi", v.dosyaYolu ? true : undefined),
        ...varsa("ek1Karsilastirma", v.ek1Karsilastirma as Ek1Karsilastirma | null),
      })),
      kontroller: b.kontroller.map((k) => ({
        id: k.kod,
        baslik: k.baslik,
        sonuc: k.sonuc,
        ...varsa("aciklama", k.aciklama),
        kaynak: k.kaynak,
      })),
      ...varsa("komisyonNotu", b.komisyonNotu),
      ...varsa("degisiklikler", b.degisiklikler as AlanDegisikligi[] | null),
    })),
    gecmis: s.gecmis.map((g) => ({
      tarih: zamanYaz(g.tarih),
      kullanici: g.yapan,
      islem: g.islem,
      ...varsa("detay", g.detay),
      ...varsa("notMetni", g.notMetni),
    })),
    guncellenme: zamanYaz(s.guncellenme),
  };
}

type SoruGrubuSatiri = Prisma.SoruGrubuGetPayload<{ include: { sorular: true } }>;
type AktarmaKaydi = Omit<NonNullable<SoruGrubu["aktarma"]>, "neden">;
type YanitKaydi = Omit<SoruYaniti, "durum">;

export function soruGrubunaCevir(g: SoruGrubuSatiri): SoruGrubu {
  return {
    id: g.id,
    baslik: g.baslik,
    ogrenciSayisi: g.ogrenciSayisi,
    sorular: g.sorular.map((s) => ({ id: s.id, ogrenci: s.ogrenciAdi, metin: s.metin, tarih: zamanYaz(s.tarih) })),
    ...(g.aktarmaNedeni && g.aktarma ? { aktarma: { neden: g.aktarmaNedeni, ...(g.aktarma as AktarmaKaydi) } } : {}),
    ...(g.yanitDurumu && g.yanit ? { yanit: { ...(g.yanit as YanitKaydi), durum: g.yanitDurumu } } : {}),
    kapsam: g.kapsam,
  };
}

/** PostgreSQL'deki veriyi domain tiplerine çevirerek verir. */
export function prismaDeposu(db: PrismaClient): VeriDeposu {
  return {
    async basvurular() {
      const satirlar = await db.basvuru.findMany({ include: BASVURU_ICERIGI, orderBy: [{ olusturulma: "asc" }, { id: "asc" }] });
      return satirlar.map(basvuruyaCevir);
    },
    async basvuru(id) {
      const s = await db.basvuru.findUnique({ where: { id }, include: BASVURU_ICERIGI });
      return s ? basvuruyaCevir(s) : undefined;
    },
    async eskiKararlar() {
      const kayitlar = await db.islemKaydi.findMany({ where: { basvuruId: null }, orderBy: [{ sira: "asc" }] });
      return kayitlar.map((k) => ({ tarih: zamanYaz(k.tarih), islem: k.islem }));
    },
    async sigortaGecmisi() {
      // Yoldaki gönderim geçmişte görünmez; bitince İletildi ya da Hata olur.
      const kayitlar = await db.sigortaGonderimi.findMany({ where: { durum: { not: "GONDERILIYOR" } }, orderBy: { tarih: "desc" } });
      return kayitlar.map((g) => ({
        id: g.id, tarih: zamanYaz(g.tarih), alici: g.alici, ogrenciSayisi: g.ogrenciSayisi, gonderen: g.gonderen,
        durum: g.durum === "GONDERILDI" ? "GONDERILDI" as const : "HATA" as const,
      }));
    },
    async soruGruplari() {
      const gruplar = await db.soruGrubu.findMany({ include: { sorular: { orderBy: { sira: "asc" } } }, orderBy: { sira: "asc" } });
      return gruplar.map(soruGrubunaCevir);
    },
    async kullanici(id) {
      const k = await db.kullanici.findUnique({ where: { id } });
      return k?.etkin ? { ...oturumKullanicisi(k), ...varsa("surum", k.oturumSurumu || undefined) } : undefined;
    },
    async ogrenci(id) {
      const k = await db.kullanici.findUnique({ where: { id, rol: "OGRENCI" }, include: { danisman: true } });
      return k ? ogrenciyeCevir(k) : undefined;
    },
    async bildirimler(kullaniciId) {
      const kayitlar = await db.bildirim.findMany({ where: { kullaniciId }, orderBy: { tarih: "desc" } });
      return kayitlar.map((b) => ({ id: b.id, tarih: zamanYaz(b.tarih), baslik: b.baslik, metin: b.metin, okundu: b.okundu, baglanti: b.baglanti ?? undefined }));
    },
    async firmaKaydi(firmaAdlari) {
      if (!firmaAdlari.length) return firmaKaydiniBirlestir([], []);
      const firma = { ad: { in: firmaAdlari } };
      const [notlar, onaylar] = await Promise.all([
        db.firmaNotu.findMany({ where: { firma }, orderBy: { tarih: "desc" } }),
        db.firmaOnayi.findMany({ where: { firma } }),
      ]);
      return firmaKaydiniBirlestir(
        notlar.map((n) => ({ metin: n.metin, yazan: n.yazan, tarih: zamanYaz(n.tarih) })),
        onaylar.map((o) => ({ madde: o.madde, deger: o.deger, tarih: zamanYaz(o.tarih) })),
      );
    },
  };
}
