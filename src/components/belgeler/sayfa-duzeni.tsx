"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { Buton } from "@/components/ui";
import { resmiKucult } from "@/lib/gunluk/kucult";

interface Sayfa {
  id: number;
  dosya: File;
  adres: string;
}

let sayac = 0;
const sayfaYap = (dosya: File): Sayfa => ({ id: ++sayac, dosya, adres: URL.createObjectURL(dosya) });

/** Sayfa sayısına göre ilk deneme; PDF sınırı aşılırsa bir kez daha küçük denenir. */
const AYARLAR = (n: number) => n <= 25
  ? [{ kenar: 1800, kalite: 0.75 }, { kenar: 1300, kalite: 0.6 }]
  : [{ kenar: 1500, kalite: 0.7 }, { kenar: 1100, kalite: 0.55 }];

/**
 * Telefonda çekilmiş defter sayfalarını sıraya koyup tek PDF yapar. Fotoğraflar telefonda
 * küçültülür (konum bilgisi silinir), PDF telefonda üretilir; sunucuya yalnızca PDF gider.
 */
export function SayfaDuzeni({ ilk, sinirBayt, yukle, kapat }: {
  ilk: File[];
  sinirBayt: number;
  yukle: (pdf: File) => Promise<boolean>;
  kapat: () => void;
}) {
  const [sayfalar, setSayfalar] = useState<Sayfa[]>(() => ilk.map(sayfaYap));
  const [ilerleme, setIlerleme] = useState("");
  const [hata, setHata] = useState("");
  const ekleGirdisi = useRef<HTMLInputElement>(null);
  // Önizleme adresleri ekran kapanırken bırakılır (etki temizliğinde değil: geliştirme
  // modundaki çift bağlama adresleri ekran açıkken silerdi).
  function bitir() {
    sayfalar.forEach((s) => URL.revokeObjectURL(s.adres));
    kapat();
  }

  function tasi(i: number, yon: -1 | 1) {
    setSayfalar((l) => {
      const yeni = [...l];
      [yeni[i], yeni[i + yon]] = [yeni[i + yon], yeni[i]];
      return yeni;
    });
  }
  function sil(i: number) {
    URL.revokeObjectURL(sayfalar[i].adres);
    setSayfalar((l) => l.filter((_, j) => j !== i));
  }

  async function pdfYap() {
    setHata("");
    try {
      const { fotograflardanPdf } = await import("@/lib/belgeler/fotograftan-pdf");
      let pdf: Uint8Array | null = null;
      for (const ayar of AYARLAR(sayfalar.length)) {
        const parcalar = [];
        for (const [i, s] of sayfalar.entries()) {
          setIlerleme(`Sayfa ${i + 1} / ${sayfalar.length} hazırlanıyor`);
          const r = await resmiKucult(s.dosya, ayar);
          parcalar.push({ jpeg: new Uint8Array(await r.blob.arrayBuffer()), en: r.en, boy: r.boy });
        }
        setIlerleme("PDF yapılıyor");
        pdf = await fotograflardanPdf(parcalar);
        if (pdf.byteLength <= sinirBayt) break;
        pdf = null;
      }
      if (!pdf) throw new Error("Sayfalar tek PDF'e sığmadı. Daha az sayfa seç ya da tarayıcı uygulamasıyla PDF yap.");
      setIlerleme("Yükleniyor");
      const tamam = await yukle(new File([pdf as Uint8Array<ArrayBuffer>], "staj-defteri.pdf", { type: "application/pdf" }));
      if (tamam) bitir();
    } catch (e) {
      setHata(e instanceof Error ? e.message : "PDF yapılamadı.");
    } finally {
      setIlerleme("");
    }
  }

  const mesgul = Boolean(ilerleme);
  return (
    <div className="mt-3 rounded-[18px] bg-card p-3 shadow-edge">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[13px] font-semibold">{sayfalar.length} sayfa · sırayı kontrol et</p>
        <p className="text-xs text-ink-5">Fotoğraflar tek PDF olur, konum bilgisi silinir.</p>
      </div>
      <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {sayfalar.map((s, i) => (
          <li key={s.id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- yerel önizleme (blob adresi) */}
            <img src={s.adres} alt={`${i + 1}. sayfa`} className="aspect-[3/4] w-full rounded-xl bg-surface object-cover" />
            <span className="absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full bg-ink px-1.5 text-[12px] font-semibold text-white">{i + 1}</span>
            <button type="button" onClick={() => sil(i)} disabled={mesgul} aria-label={`${i + 1}. sayfayı çıkar`}
              className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-card/90 text-ink shadow-edge disabled:opacity-50">
              <X className="size-3.5" aria-hidden="true" />
            </button>
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
              <button type="button" onClick={() => tasi(i, -1)} disabled={mesgul || i === 0} aria-label={`${i + 1}. sayfayı öne al`}
                className="grid size-8 place-items-center rounded-full bg-card/90 text-ink shadow-edge disabled:invisible">
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => tasi(i, 1)} disabled={mesgul || i === sayfalar.length - 1} aria-label={`${i + 1}. sayfayı geri al`}
                className="grid size-8 place-items-center rounded-full bg-card/90 text-ink shadow-edge disabled:invisible">
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => ekleGirdisi.current?.click()} disabled={mesgul}
            className="grid aspect-[3/4] w-full place-items-center rounded-xl text-[12px] font-medium text-ink-3 shadow-edge hover:bg-surface disabled:opacity-50">
            <span className="flex flex-col items-center gap-1"><ImagePlus className="size-5" aria-hidden="true" /> Sayfa ekle</span>
          </button>
          <input ref={ekleGirdisi} type="file" accept="image/*" multiple hidden aria-label="Sayfa fotoğrafı ekle"
            onChange={(e) => {
              const d = [...(e.target.files ?? [])].filter((f) => f.type.startsWith("image/"));
              e.target.value = "";
              if (d.length) setSayfalar((l) => [...l, ...d.map(sayfaYap)]);
            }} />
        </li>
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Buton varyant="sig" boyut="kucuk" onClick={pdfYap} disabled={mesgul || sayfalar.length === 0}>
          {mesgul ? `${ilerleme}…` : "PDF yap ve yükle"}
        </Buton>
        <Buton varyant="hayalet" boyut="kucuk" onClick={bitir} disabled={mesgul}>Vazgeç</Buton>
      </div>
      {hata && <p role="alert" className="mt-2 text-[13px] text-ember">{hata}</p>}
    </div>
  );
}
