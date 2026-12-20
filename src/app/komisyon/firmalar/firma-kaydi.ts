"use client";

import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import type { FirmaKaydi as FirmaKaydiVerisi, FirmaOnaylari } from "@/lib/domain/firmalar";

/** Veritabanısız demoda tarayıcıda tutulan kayıt. */
interface FirmaKaydi {
  notlar: string[];
  onaylar: FirmaOnaylari;
}

const BOS_KAYIT: FirmaKaydi = { notlar: [], onaylar: {} };
const DEGISIKLIK = "staj-takip:firma-kaydi";
const anahtar = (id: string) => `${DEGISIKLIK}:${id}`;

function aboneOl(bildir: () => void) {
  window.addEventListener(DEGISIKLIK, bildir);
  window.addEventListener("storage", bildir);
  return () => {
    window.removeEventListener(DEGISIKLIK, bildir);
    window.removeEventListener("storage", bildir);
  };
}

function hamKayit(id?: string): string | null {
  try {
    return id ? window.localStorage.getItem(anahtar(id)) : null;
  } catch {
    return null;
  }
}

function kaydiOku(ham: string | null): FirmaKaydi {
  if (!ham) return BOS_KAYIT;
  try {
    const kayit: FirmaKaydi = JSON.parse(ham);
    if (!Array.isArray(kayit?.notlar) || !kayit.onaylar) return BOS_KAYIT;
    return {
      notlar: kayit.notlar.filter((not) => typeof not === "string"),
      onaylar: Object.fromEntries(Object.entries(kayit.onaylar).filter(([, deger]) => typeof deger === "string")),
    };
  } catch {
    return BOS_KAYIT;
  }
}

export function useFirmaKaydi(id?: string): FirmaKaydi {
  return kaydiOku(useSyncExternalStore(aboneOl, () => hamKayit(id), () => null));
}

export function firmaKaydiniGuncelle(id: string, guncelle: (kayit: FirmaKaydi) => FirmaKaydi) {
  try {
    const kayit = guncelle(kaydiOku(hamKayit(id)));
    window.localStorage.setItem(anahtar(id), JSON.stringify(kayit));
    window.dispatchEvent(new Event(DEGISIKLIK));
    return true;
  } catch {
    return false;
  }
}

const TARAYICI_HATASI = "Tarayıcı kaydına yazılamadı. Saklama ayarlarını kontrol edip tekrar dene.";

async function gonder(adres: string, govde: unknown): Promise<string | null> {
  try {
    const yanit = await fetch(adres, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(govde) });
    if (yanit.ok) return null;
    const veri = (await yanit.json().catch(() => ({}))) as { hata?: string };
    return veri.hata ?? "Kaydedilemedi. Tekrar dene.";
  } catch {
    return "Sunucuya ulaşılamadı. Tekrar dene.";
  }
}

/**
 * Firma notları ve onayları: veritabanı varsa sunucudan gelen kayıt (`sunucu`) ve API; yoksa
 * eski tarayıcı kaydı (demo). İşlevler hata metni ya da başarıda `null` döner.
 */
export function useFirmaKaydiKaynagi(firmaId: string, sunucu?: FirmaKaydiVerisi) {
  const yerel = useFirmaKaydi(sunucu ? undefined : firmaId);
  const router = useRouter();
  if (sunucu) {
    const adres = `/api/firmalar/${encodeURIComponent(firmaId)}`;
    const yenile = (h: string | null) => {
      if (!h) router.refresh();
      return h;
    };
    return {
      kayit: sunucu,
      notEkle: async (metin: string) => yenile(await gonder(`${adres}/not`, { metin })),
      onayla: async (onaylar: FirmaOnaylari) => yenile(await gonder(`${adres}/onay`, { onaylar })),
    };
  }
  const yerelKayit: FirmaKaydiVerisi = { notlar: yerel.notlar.map((metin) => ({ metin })), onaylar: yerel.onaylar };
  return {
    kayit: yerelKayit,
    notEkle: async (metin: string) =>
      firmaKaydiniGuncelle(firmaId, (k) => ({ ...k, notlar: [metin, ...k.notlar] })) ? null : TARAYICI_HATASI,
    onayla: async (onaylar: FirmaOnaylari) =>
      firmaKaydiniGuncelle(firmaId, (k) => ({ ...k, onaylar: { ...k.onaylar, ...onaylar } })) ? null : TARAYICI_HATASI,
  };
}
