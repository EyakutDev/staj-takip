import type { BasvuruDurumu } from "../domain/types";

export class NotHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

export function notGirdisiniAyikla(govde: unknown): boolean {
  const girildi = govde && typeof govde === "object" ? (govde as Record<string, unknown>).girildi : undefined;
  if (typeof girildi !== "boolean") throw new NotHatasi("Geçersiz işlem.", 400);
  return girildi;
}

/**
 * Not girişi yalnızca komisyonun tamamladığı stajda işaretlenir. Aynı isteğin tekrarı (zaten
 * işaretli ya da zaten geri alınmış) hata değildir, yalnızca bir şey yazılmaz.
 */
export function notIsaretiPlani(once: { durum: BasvuruDurumu; isaretli: boolean }, girildi: boolean) {
  if (once.durum !== "TAMAMLANDI") throw new NotHatasi("Not girişi yalnızca tamamlanan stajda işaretlenir.", 409);
  return {
    degisti: once.isaretli !== girildi,
    islem: girildi ? "Not girişi işaretlendi" : "Not girişi işareti geri alındı",
  };
}
