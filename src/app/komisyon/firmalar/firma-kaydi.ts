"use client";

import { useSyncExternalStore } from "react";
import type { FirmaOnaylari } from "@/lib/domain/firmalar";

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
