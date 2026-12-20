import { gunFarki, isGunuSay } from "./kurallar";
import { resmiTatiller, STAJ_KURALLARI } from "../config/staj-kurallari";
import type { Basvuru } from "./types";

type SayacGirdisi = Pick<Basvuru, "durum" | "baslangic" | "bitis" | "cumartesi" | "ek1">;

function gunEkle(iso: string, gun: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + gun);
  return d.toISOString().slice(0, 10);
}

function stajIsGunu(b: SayacGirdisi): number {
  const yil = Number(b.baslangic.slice(0, 4));
  const sonYil = Number(b.bitis.slice(0, 4));
  const tatiller = resmiTatiller(yil).concat(sonYil === yil ? [] : resmiTatiller(sonYil));
  return isGunuSay(b.baslangic, b.bitis, tatiller, { cumartesi: b.cumartesi ?? b.ek1?.cumartesi === "E" });
}

/** Öğrencinin ana sayfasında gösterilen "sıradaki tarih". */
export type SiradakiTarih = {
  /** Kartın başlığı, ör. "Son yükleme günü". */
  etiket: string;
  /** Tarih (YYYY-AA-GG); tarihi bölüm duyurusunda olan adımlarda yok. */
  tarih?: string;
  /** Bugünden tarihe kalan takvim günü; tarih geçmişse negatif. */
  kalanGun?: number;
  /** Kısa açıklama. */
  not: string;
  /** Tarih geçti ya da çok yakın: kart uyarı rengine döner. */
  acil: boolean;
};

const YAKIN_GUN = 7;

/**
 * Başvuru durumuna göre öğrencinin o an yetişmesi gereken tarih:
 * başvuru ve düzeltmede son yükleme günü (md. 21, başlangıçtan 20 gün önce), onay ve sigorta
 * aşamasında stajın başlangıcı, stajda bitişi, staj sonunda defter teslimi (tarihi duyuruda).
 */
export function siradakiTarih(b: SayacGirdisi, bugun: string): SiradakiTarih {
  const tarihli = (etiket: string, tarih: string, not: string, gecti?: string): SiradakiTarih => {
    const kalanGun = gunFarki(bugun, tarih);
    return { etiket, tarih, kalanGun, not: kalanGun < 0 && gecti ? gecti : not, acil: kalanGun <= YAKIN_GUN };
  };
  switch (b.durum) {
    case "TASLAK":
    case "DUZELTME_BEKLIYOR":
      return tarihli(
        "Son yükleme günü",
        gunEkle(b.baslangic, -STAJ_KURALLARI.basvuruEnGecGunOnce),
        b.durum === "TASLAK"
          ? "Belgelerin staj başlangıcından en az 20 gün önce yüklenmiş olmalı."
          : "Düzeltilen belgeyi bu tarihe kadar yeniden yükle.",
        "Son yükleme günü geçti. Komisyonla görüş.",
      );
    case "GONDERILDI":
    case "INCELENIYOR":
      return tarihli("Staj başlangıcı", b.baslangic, "Şimdilik senden bir şey beklenmiyor. Komisyon kararı bildirim ve e-postayla gelir.");
    case "ONAYLANDI":
      return tarihli("Staj başlangıcı", b.baslangic, "Başvurun onaylandı. Sigorta girişin için staj bürosuna iletilecek.");
    case "BUROYA_ILETILDI":
      return tarihli("Staj başlangıcı", b.baslangic, "Başlamadan yaklaşık 3 gün önce e-Devlet'ten SGK girişini kontrol et.");
    case "STAJDA":
      return tarihli("Staj bitişi", b.bitis, "Her iş günü için defterine en az bir sayfa yaz.", "Staj bitti. Defterini teslim et.");
    case "STAJ_SONU_INCELEME":
      return { etiket: "Defter teslim edildi", not: "Komisyon defterini inceliyor.", acil: false };
    case "STAJ_SONU_DUZELTME":
      return { etiket: "Defter düzeltmesi", not: "Teslim tarihi ve yöntemi bölümün dönem duyurusunda.", acil: true };
    case "TAMAMLANDI":
      return { etiket: "Staj tamamlandı", not: `${stajIsGunu(b)} iş günü stajın sayıldı.`, acil: false };
  }
}
