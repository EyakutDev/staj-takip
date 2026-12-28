"use client";

import clsx from "clsx";
import { BELGE_ETIKETLERI } from "@/lib/config/staj-kurallari";
import type { Ek1Okuma } from "@/lib/domain/denetim";
import { FIRMA_ALANLARI, firmaAlanDegeri } from "@/lib/domain/firmalar";
import type { Belge, KontrolMaddesi, KontrolSonucu } from "@/lib/domain/types";

/** Kontrol kimliği "md-9" → 9; EK-1 dışı kontrollerde null. */
export const maddeNo = (id: string): number | null => (/^md-(\d+)$/.test(id) ? Number(id.slice(3)) : null);

const maskeTc = (t?: string) => (t && t.length === 11 ? `${t.slice(0, 3)}•••••${t.slice(-3)}` : (t ?? ""));

/** EK-1'de bir maddenin belgede yazan değeri (kırpıntı ve satırlar için). */
export function maddeDegeri(o: Ek1Okuma, madde: number): string {
  if (madde in FIRMA_ALANLARI) return firmaAlanDegeri(o, madde);
  const d: Record<number, string | undefined> = {
    1: o.ogrenciNo,
    2: o.adSoyad,
    3: maskeTc(o.tcKimlik),
    4: [o.ogrenciEposta, o.ogrenciTelefon].filter(Boolean).join(" · "),
    11: o.yurtDisi,
    12: `${o.baslangic ?? ""} – ${o.bitis ?? ""}`,
    13: o.cumartesi,
    14: o.ucret,
    21: o.onayTarihi,
    25: o.baslikKutusu ? `${o.baslikKutusu.dokumanNo} · Rev ${o.baslikKutusu.revizyonNo} · ${o.baslikKutusu.revizyonTarihi || "—"}` : "",
    26: `${o.baslangic ?? ""} – ${o.bitis ?? ""}`,
  };
  return d[madde] ?? "";
}

interface Satir {
  maddeler: number[];
  etiket: string;
}

const BOLUMLER: { baslik: string; satirlar: Satir[] }[] = [
  {
    baslik: "Öğrencinin",
    satirlar: [
      { maddeler: [1], etiket: "Numarası" },
      { maddeler: [2], etiket: "Adı soyadı" },
      { maddeler: [3], etiket: "T.C. kimlik no" },
      { maddeler: [4], etiket: "E-posta · telefon" },
    ],
  },
  {
    baslik: "Staj yapılan yerin",
    satirlar: [
      { maddeler: [5], etiket: "Adı" },
      { maddeler: [6], etiket: "Faaliyet alanı" },
      { maddeler: [7], etiket: "Telefonu" },
      { maddeler: [8], etiket: "E-postası" },
      { maddeler: [9], etiket: "Çalışan sayısı" },
      { maddeler: [10], etiket: "Mühendis sayısı" },
    ],
  },
  {
    baslik: "Staj",
    satirlar: [
      { maddeler: [11], etiket: "Yurt dışı (E/H)" },
      { maddeler: [12, 26], etiket: "Başlama – bitiş" },
      { maddeler: [13], etiket: "Cumartesi (E/H)" },
      { maddeler: [14], etiket: "Ücret (E/H)" },
    ],
  },
  {
    baslik: "İşveren veya yetkilinin",
    satirlar: [
      { maddeler: [15], etiket: "Adı soyadı" },
      { maddeler: [16], etiket: "Görev unvanı" },
      { maddeler: [17], etiket: "E-postası" },
      { maddeler: [18], etiket: "Telefonu" },
      { maddeler: [21], etiket: "Onay tarihi" },
    ],
  },
];

const AGIRLIK: Record<KontrolSonucu, number> = { TAMAM: 0, UYARI: 1, OKUNAMADI: 2, EKSIK: 3 };

export interface BelgeSecimi {
  aktif: string | null;
  sec: (id: string) => void;
  /** Yalnızca sorunlu satırlar belirgin. */
  sorunlu: boolean;
}

/** Bir veya birkaç maddenin en kötü sonucu. */
function enKotu(kontroller: Map<number, KontrolMaddesi>, maddeler: number[]) {
  let sec: KontrolMaddesi | undefined;
  for (const m of maddeler) {
    const k = kontroller.get(m);
    if (k && (!sec || AGIRLIK[k.sonuc] > AGIRLIK[sec.sonuc])) sec = k;
  }
  return sec;
}

const ISARET_RENK: Record<KontrolSonucu, string> = {
  TAMAM: "bg-ok",
  UYARI: "bg-amber",
  OKUNAMADI: "bg-signal",
  EKSIK: "bg-ember",
};
const KUTU_RENK: Record<KontrolSonucu, string> = {
  TAMAM: "shadow-[0_0_0_1.5px_var(--ok)]",
  UYARI: "shadow-[0_0_0_1.5px_var(--amber)] bg-amber-bg/50",
  OKUNAMADI: "shadow-[0_0_0_1.5px_var(--signal)] bg-signal-bg/50",
  EKSIK: "shadow-[0_0_0_1.5px_var(--ember)] bg-ember-bg/50",
};

/** Kenar boşluğundaki madde işareti: doğru → yeşil nokta, sorunlu → numaralı daire. */
function Isaret({ kontrol, madde, degisti, aktif, sec }: { kontrol?: KontrolMaddesi; madde: number; degisti: boolean; aktif: boolean; sec: () => void }) {
  if (!kontrol) return <span className="size-[22px]" />;
  const numarali = kontrol.sonuc !== "TAMAM" || degisti;
  return (
    <button
      type="button"
      onClick={sec}
      title={kontrol.baslik}
      className={clsx(
        "grid size-[22px] shrink-0 place-items-center rounded-full",
        aktif && "ring-4 ring-amber/25",
      )}
    >
      {numarali ? (
        <span className={clsx("grid size-[22px] place-items-center rounded-full text-[11px] font-bold text-white", ISARET_RENK[kontrol.sonuc])}>
          {madde}
        </span>
      ) : (
        <span className="size-3 rounded-full bg-ok/55" />
      )}
    </button>
  );
}

/**
 * EK-1'in sadeleştirilmiş görünümü: satırlar okunan değerlerden, işaretler kontrollerden.
 * Yerleşim ekrana değil kâğıdın genişliğine uyar: dar bilgisayar panelinde etiket değerin üstüne geçer.
 */
export function Ek1Belgesi({ okuma, belge, secim }: { okuma: Ek1Okuma; belge: Belge; secim: BelgeSecimi }) {
  const kontroller = new Map<number, KontrolMaddesi>();
  for (const k of belge.kontroller) {
    const n = maddeNo(k.id);
    if (n !== null) kontroller.set(n, k);
  }
  const degisen = new Set((belge.degisiklikler ?? []).map((d) => d.madde));
  const bk = okuma.baslikKutusu;

  const satirSoluk = (k?: KontrolMaddesi, degisti = false) => secim.sorunlu && (!k || k.sonuc === "TAMAM") && !degisti;

  const isaretVe = (maddeler: number[]) => {
    const k = enKotu(kontroller, maddeler);
    const m = maddeler.find((x) => kontroller.get(x)?.sonuc !== "TAMAM") ?? maddeler[0];
    return (
      <Isaret
        kontrol={k}
        madde={m}
        degisti={maddeler.some((x) => degisen.has(x))}
        aktif={!!k && secim.aktif === `${belge.id}:${k.id}`}
        sec={() => k && secim.sec(`${belge.id}:${k.id}`)}
      />
    );
  };

  const baslikK = enKotu(kontroller, [0, 25]);
  return (
    <div className="@container mx-auto flex w-full max-w-[560px] flex-col gap-3">
      <div className={clsx("flex items-stretch gap-3", satirSoluk(baslikK) && "opacity-40")}>
        <div className="flex w-[22px] items-center">
          {isaretVe([0, 25])}
        </div>
        <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_136px] border @max-[250px]:grid-cols-1 @md:grid-cols-[1fr_170px] border-ink text-[11px]">
          <div className="flex items-center px-2.5 py-2 font-semibold uppercase">Zorunlu staj kabul formu (yaz stajı)</div>
          <div className={clsx("border-l border-ink @max-[250px]:border-l-0 @max-[250px]:border-t px-2 py-1.5 font-mono text-[9.5px] leading-[1.5] text-ink-3", baslikK && baslikK.sonuc !== "TAMAM" && KUTU_RENK[baslikK.sonuc])}>
            {bk ? (
              <>
                {bk.dokumanNo}
                <br />
                Rev. {bk.revizyonNo} · {bk.revizyonTarihi || "—"}
                <br />
                Sayfa {bk.sayfaNo}
              </>
            ) : (
              "Başlık kutusu okunamadı"
            )}
          </div>
        </div>
      </div>

      {BOLUMLER.map((bolum) => (
        <div key={bolum.baslik} className="flex flex-col gap-[5px]">
          <div className="ml-[34px] border border-[#cfcfca] bg-surface px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.02em]">
            {bolum.baslik}
          </div>
          {bolum.satirlar.map((s) => {
            const k = enKotu(kontroller, s.maddeler);
            const degisti = s.maddeler.some((m) => degisen.has(m));
            const sorunlu = k && k.sonuc !== "TAMAM";
            const deger = maddeDegeri(okuma, s.maddeler[0]);
            return (
              <div key={s.etiket} className={clsx("flex items-center gap-3 transition-opacity", satirSoluk(k, degisti) && "opacity-40")}>
                {isaretVe(s.maddeler)}
                <div className="flex min-w-0 flex-1 items-center gap-3 @max-[250px]:flex-col @max-[250px]:items-stretch @max-[250px]:gap-0">
                  <span className="w-[92px] shrink-0 border-b border-dotted border-[#cfcfca] pb-0.5 text-[10.5px] text-ink-5 @max-[250px]:w-auto @max-[250px]:border-0 @md:w-[150px]">{s.etiket}</span>
                  <span
                    className={clsx(
                      "min-h-[22px] min-w-0 flex-1 border-b wrap-anywhere border-dotted border-[#cfcfca] px-1.5 pb-0.5 pt-[3px]",
                      sorunlu || degisti
                        ? clsx("rounded-[3px] border-0 font-serif text-[14px] italic text-[#1f3a93]", KUTU_RENK[degisti && !sorunlu ? "TAMAM" : k!.sonuc])
                        : "font-mono text-[11.5px]",
                    )}
                  >
                    {deger || <span className="text-ink-5 not-italic">(boş)</span>}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <div className="ml-[34px] grid grid-cols-2 gap-3">
        {[
          { maddeler: [19, 20], baslik: "İmza / kaşe", firma: true },
          { maddeler: [22], baslik: "Öğrenci imzası", firma: false },
        ].map((kutu) => {
          const k = enKotu(kontroller, kutu.maddeler);
          return (
            <div key={kutu.baslik} className={clsx("relative flex gap-2", satirSoluk(k) && "opacity-40")}>
              <div className="absolute -left-[34px] top-2">
                {isaretVe(kutu.maddeler)}
              </div>
              <div className={clsx("relative h-[96px] flex-1 border border-[#cfcfca]", k && k.sonuc !== "TAMAM" && KUTU_RENK[k.sonuc])}>
                <span className="absolute left-2 top-1.5 text-[9.5px] text-ink-5">{kutu.baslik}</span>
                {kutu.firma ? (
                  <>
                    <span className="absolute right-4 top-3 grid size-[66px] place-items-center rounded-full border-[1.5px] border-[#5b6bd6]/70 p-1 text-center text-[6.5px] font-semibold leading-tight text-[#5b6bd6]/80">
                      {(okuma.firmaAdi ?? "").toLocaleUpperCase("tr-TR")}
                    </span>
                    <svg viewBox="0 0 120 30" className="absolute bottom-4 left-4 w-[110px] text-[#1f2a5a]">
                      <path d="M4 22c18-14 26 6 40-4s16-14 30 2 26-6 42-10" fill="none" stroke="currentColor" strokeWidth="1.6" />
                    </svg>
                  </>
                ) : (
                  <svg viewBox="0 0 120 30" className="absolute bottom-5 left-6 w-[90px] text-[#1f2a5a]">
                    <path d="M4 18c10-10 20 8 30-2s18 6 28-4 20 8 34 0" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** EK-1 dışı belgeler için görünüm: dosya bilgisi ve kontrolleri satır satır. */
export function GenelBelge({ belge, secim }: { belge: Belge; secim: BelgeSecimi }) {
  const son = belge.surumler.at(-1);
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3">
      <div className="ml-[34px] border border-ink px-3 py-2.5 text-[11px] font-semibold uppercase">{BELGE_ETIKETLERI[belge.tur]}</div>
      {son && (
        <p className="ml-[34px] font-mono text-[11px] text-ink-5">
          {son.dosyaAdi} · {son.sayfaSayisi} sayfa
        </p>
      )}
      {belge.kontroller.map((k) => {
        const id = `${belge.id}:${k.id}`;
        return (
          <div key={k.id} className={clsx("flex items-center gap-3", secim.sorunlu && k.sonuc === "TAMAM" && "opacity-40")}>
            <button type="button" onClick={() => secim.sec(id)} className={clsx("grid size-[22px] place-items-center rounded-full", secim.aktif === id && "ring-4 ring-amber/25")}>
              {k.sonuc === "TAMAM" ? (
                <span className="size-3 rounded-full bg-ok/55" />
              ) : (
                <span className={clsx("grid size-[22px] place-items-center rounded-full text-[11px] font-bold text-white", ISARET_RENK[k.sonuc])}>!</span>
              )}
            </button>
            <span className="flex-1 border-b border-dotted border-[#cfcfca] pb-0.5 text-[12px]">
              {k.baslik}
              {k.aciklama && <span className="text-ink-5"> · {k.aciklama}</span>}
            </span>
          </div>
        );
      })}
      {belge.kontroller.length === 0 && <p className="ml-[34px] text-[13px] text-ink-5">Bu belge için kontrol yok.</p>}
      <div className="ml-[34px] mt-2 space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-1.5 rounded bg-surface" style={{ width: `${62 + ((i * 17) % 34)}%` }} />
        ))}
      </div>
    </div>
  );
}
