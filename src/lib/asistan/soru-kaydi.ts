"use client";

import { useSyncExternalStore } from "react";
import type { SoruGrubu } from "../domain/types";
import type { AsistanYaniti, Kaynak } from "./yanitlayici";

const ANAHTAR = "staj-takip:asistan-soru-gruplari";

function aboneOl(bildir: () => void) {
  window.addEventListener(ANAHTAR, bildir);
  window.addEventListener("storage", bildir);
  return () => {
    window.removeEventListener(ANAHTAR, bildir);
    window.removeEventListener("storage", bildir);
  };
}

function hamKayit(): string | null {
  try { return window.localStorage.getItem(ANAHTAR); } catch { return null; }
}

function listeyiOku(ham: string | null): SoruGrubu[] {
  if (!ham) return [];
  try {
    const liste: unknown = JSON.parse(ham);
    return Array.isArray(liste) ? liste.filter((g) => g && typeof g.id === "string" && Array.isArray(g.sorular)) : [];
  } catch {
    return [];
  }
}

export function useSoruGruplari(ilk: SoruGrubu[]) {
  const kayit = listeyiOku(useSyncExternalStore(aboneOl, hamKayit, () => null));
  return [...new Map([...ilk, ...kayit].map((g) => [g.id, g])).values()];
}

function kaydet(gruplar: SoruGrubu[]) {
  window.localStorage.setItem(ANAHTAR, JSON.stringify(gruplar));
  window.dispatchEvent(new Event(ANAHTAR));
}

export function soruGrubunuKaydet(grup: SoruGrubu) {
  const onceki = listeyiOku(hamKayit());
  kaydet([...onceki.filter((g) => g.id !== grup.id), grup]);
}

const soruAnahtari = (soru: string) => soru.normalize("NFC").toLocaleLowerCase("tr-TR")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function benzerSoru(a: string, b: string) {
  const x = new Set(soruAnahtari(a).split(" "));
  const y = new Set(soruAnahtari(b).split(" "));
  const ortak = [...x].filter((k) => y.has(k)).length;
  return soruAnahtari(a) === soruAnahtari(b) || (ortak >= 5 && ortak / new Set([...x, ...y]).size >= 0.85 &&
    (a.match(/\d+/gu) ?? []).join(" ") === (b.match(/\d+/gu) ?? []).join(" "));
}

/** Onay rozeti yalnızca komisyonun arşive aldığı ve aynı soruya verdiği yanıtta kullanılır. */
export function arsivYaniti(soru: string, ilk: SoruGrubu[]): AsistanYaniti | undefined {
  const gruplar = [...new Map([...ilk, ...listeyiOku(hamKayit())].map((g) => [g.id, g])).values()];
  const eslesen = gruplar.filter((g) => g.yanit?.arsivde && g.yanit.durum !== "OTOMATIK" &&
    g.sorular.some((s) => soruAnahtari(s.metin) === soruAnahtari(soru)));
  if (eslesen.length !== 1) return;
  const yanit = eslesen[0].yanit!;
  return { tur: "YANIT", metin: yanit.metin, dogrulandi: true,
    kaynaklar: yanit.kaynaklar.map((baslik) => ({ baslik, guncelleme: yanit.tarih.slice(0, 10) })) };
}

const kaynakAdi = (k: Kaynak) => [k.baslik, k.madde].filter(Boolean).join(" · ");

export function asistanSorusunuKaydet(soru: string, ogrenci: string, yanit: AsistanYaniti) {
  const aktarilan = yanit.tur === "YETKILIYE_AKTARILDI";
  const kaynakli = yanit.tur === "YANIT" && !yanit.dogrulandi && yanit.kaynaklar.some((k) => k.alinti);
  if (!aktarilan && !kaynakli) return;

  const tarih = new Date().toISOString();
  const kayitlar = listeyiOku(hamKayit());
  const neden = aktarilan ? yanit.neden ?? "KAYNAK_YETERSIZ" : undefined;
  const grup = aktarilan ? kayitlar.find((g) => !g.yanit && g.aktarma?.neden === neden &&
    g.sorular.some((s) => benzerSoru(s.metin, soru))) : undefined;
  if (grup?.sorular.some((s) => s.ogrenci === ogrenci && soruAnahtari(s.metin) === soruAnahtari(soru))) return;

  const kayit = { id: crypto.randomUUID(), ogrenci, metin: soru, tarih };
  const kaynaklar = yanit.kaynaklar ?? [];
  const alintilar = kaynaklar.flatMap((k) => k.alinti ? [`${k.alinti} (${kaynakAdi(k)})`] : []);
  if (grup) {
    soruGrubunuKaydet({ ...grup, sorular: [...grup.sorular, kayit],
      ogrenciSayisi: grup.ogrenciSayisi + Number(!grup.sorular.some((s) => s.ogrenci === ogrenci)) });
    return;
  }
  soruGrubunuKaydet({
    id: kayit.id, baslik: soru, ogrenciSayisi: 1, sorular: [kayit], kapsam: "Staj asistanı",
    aktarma: neden ? {
      neden, tarih, aciklama: yanit.metin,
      bakilan: kaynaklar.map((k) => ({ ad: kaynakAdi(k), konu: k.alinti ?? "İlgili kaynak" })),
      taslak: alintilar.join("\n\n"),
    } : undefined,
    yanit: kaynakli ? {
      metin: alintilar.join("\n\n"), durum: "OTOMATIK", kaynaklar: kaynaklar.map(kaynakAdi),
      alici: 1, arsivde: false, tarih,
    } : undefined,
  });
}
