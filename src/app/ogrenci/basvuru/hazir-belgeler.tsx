"use client";

import clsx from "clsx";
import { Download, FileSpreadsheet, FileText, RefreshCw, Share2, Sparkles } from "lucide-react";
import { useState } from "react";
import { Buton } from "@/components/ui";

export type HazirBelgeGirdisi = { firma: string; baslangic: string; cumartesi: boolean; ucretli: boolean };

type Tanim = { kod: "ek1" | "ek3" | "ek2"; ad: string; aciklama: string; adres: string; dosyaAdi: string; excel?: boolean };

const TANIMLAR: Tanim[] = [
  {
    kod: "ek1", ad: "EK-1 · Staj kabul formu", aciklama: "Firmaya imzalat ve kaşelet. Firma bölümünü firma doldurur.",
    adres: "/api/basvurular/ek1-pdf", dosyaAdi: "EK-1-Yaz-Staji-Kabul-Formu.pdf",
  },
  {
    kod: "ek3", ad: "EK-3 · Staj listesi (Excel)", aciklama: "T.C. kimlik ve doğum tarihi sütunlarını tamamla.",
    adres: "/api/basvurular/hazir-belge?tur=ek3", dosyaAdi: "EK-3-Staj-ve-Ucret-Listesi.xlsx", excel: true,
  },
  {
    kod: "ek2", ad: "Ek 2 · İşsizlik fonu bilgi formu", aciklama: "Vergi, SGK, banka ve ücret bilgilerini firma doldurur.",
    adres: "/api/basvurular/hazir-belge?tur=ek2", dosyaAdi: "Ek-2-Issizlik-Fonu-Bilgi-Formu.pdf",
  },
];

const anahtar = (g: HazirBelgeGirdisi) => JSON.stringify([g.firma.trim(), g.baslangic, g.cumartesi, g.ucretli]);

/** Tarayıcı dosya paylaşımını destekliyor mu (çoğunlukla telefonlar). */
function paylasilabilir(dosyalar: File[]) {
  return typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: dosyalar });
}

function indir(dosya: File) {
  const url = URL.createObjectURL(dosya);
  const a = document.createElement("a");
  a.href = url;
  a.download = dosya.name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Formdaki bilgilerle doldurulmuş belgeler. Önce bir kez hazırlanır (her EK-1 indirmesi sunucuda
 * kayıt açtığı için), sonra dosya olarak indirilir ya da telefonun paylaşma menüsüyle gönderilir.
 * Paylaşma doğrudan dokunuşla çağrılır: araya istek girerse tarayıcı izin vermez.
 */
export function HazirBelgeler({ girdi, hazir, eksik }: { girdi: HazirBelgeGirdisi; hazir: boolean; eksik?: string }) {
  const [dosyalar, setDosyalar] = useState<{ anahtar: string; liste: Partial<Record<Tanim["kod"], File>> }>();
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const [hata, setHata] = useState("");
  const [paylasimHatasi, setPaylasimHatasi] = useState("");

  const tanimlar = TANIMLAR.filter((t) => t.kod !== "ek2" || girdi.ucretli);
  const guncel = dosyalar?.anahtar === anahtar(girdi);
  const hazirDosyalar = guncel ? tanimlar.map((t) => dosyalar!.liste[t.kod]).filter((d): d is File => Boolean(d)) : [];
  const hepsiHazir = guncel && hazirDosyalar.length === tanimlar.length;

  async function hazirla() {
    setHazirlaniyor(true);
    setHata("");
    setPaylasimHatasi("");
    const govde = JSON.stringify({ firma: girdi.firma, baslangic: girdi.baslangic, cumartesi: girdi.cumartesi, ucretli: girdi.ucretli });
    try {
      const sonuclar = await Promise.all(tanimlar.map(async (t) => {
        const yanit = await fetch(t.adres, { method: "POST", headers: { "Content-Type": "application/json" }, body: govde });
        if (!yanit.ok) {
          const veri = (await yanit.json().catch(() => ({}))) as { hata?: string };
          throw new Error(veri.hata ?? `${t.ad} hazırlanamadı.`);
        }
        const blob = await yanit.blob();
        return [t.kod, new File([blob], t.dosyaAdi, { type: blob.type })] as const;
      }));
      setDosyalar({ anahtar: anahtar(girdi), liste: Object.fromEntries(sonuclar) });
    } catch (e) {
      setHata(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Sunucuya ulaşılamadı. Tekrar dene.");
    } finally {
      setHazirlaniyor(false);
    }
  }

  async function paylas(liste: File[]) {
    setPaylasimHatasi("");
    try {
      await navigator.share({ files: liste, title: "Staj başvuru belgelerim" });
    } catch (e) {
      // Kullanıcı menüyü kapattıysa hata göstermeyiz.
      if (!(e instanceof DOMException && e.name === "AbortError")) setPaylasimHatasi("Paylaşılamadı. Dosyayı indirip gönderebilirsin.");
    }
  }

  const toplu = hepsiHazir && paylasilabilir(hazirDosyalar);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3 rounded-[20px] bg-signal-bg px-4 py-3.5">
        <Sparkles className="size-5 shrink-0 text-signal" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-[13.5px] text-ink-2">
          {hepsiHazir
            ? "Belgelerin yukarıdaki bilgilerle dolduruldu. İndir ya da telefonundan doğrudan paylaş."
            : dosyalar && !guncel
              ? "Bilgilerin değişti. Belgeleri yeni bilgilerle yeniden hazırla."
              : "Yukarıdaki bilgilerle belgelerini senin için dolduralım. Sana yalnızca imza ve kaşe kalır."}
        </p>
        {!hepsiHazir ? (
          <Buton varyant="sig" boyut="kucuk" className="shrink-0 max-sm:w-full" onClick={hazirla} disabled={!hazir || hazirlaniyor}
            title={!hazir ? eksik : undefined}>
            {dosyalar ? <RefreshCw className="size-3.5" /> : <Sparkles className="size-3.5" />}
            {hazirlaniyor ? "Hazırlanıyor…" : dosyalar ? "Yeniden hazırla" : "Belgelerimi hazırla"}
          </Buton>
        ) : toplu ? (
          <Buton varyant="sig" boyut="kucuk" className="shrink-0 max-sm:w-full" onClick={() => paylas(hazirDosyalar)}>
            <Share2 className="size-3.5" /> Hepsini paylaş
          </Buton>
        ) : null}
      </div>
      {!hazir && eksik && <p className="text-[12.5px] text-ink-5">{eksik}</p>}
      {hata && <p role="alert" className="text-[13px] text-ember">{hata}</p>}
      {paylasimHatasi && <p role="alert" className="text-[13px] text-ember">{paylasimHatasi}</p>}

      <ul className="grid gap-2.5 md:grid-cols-2">
        {tanimlar.map((t) => {
          const dosya = guncel ? dosyalar!.liste[t.kod] : undefined;
          const Ikon = t.excel ? FileSpreadsheet : FileText;
          return (
            <li key={t.kod} className={clsx("flex flex-col gap-3 rounded-[20px] px-4 py-3.5 shadow-edge", dosya ? "bg-card" : "bg-surface")}>
              <div className="flex items-start gap-3">
                <span className={clsx("grid size-10 shrink-0 place-items-center rounded-xl",
                  t.excel ? "bg-ok-bg text-ok" : "bg-ember-bg text-ember")}>
                  <Ikon className="size-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold">{t.ad}</div>
                  <p className="text-[12.5px] text-ink-5">{t.aciklama}</p>
                </div>
              </div>
              {dosya && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => indir(dosya)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium shadow-edge hover:bg-surface">
                    <Download className="size-3.5" aria-hidden="true" /> İndir
                  </button>
                  {paylasilabilir([dosya]) && (
                    <button type="button" onClick={() => paylas([dosya])}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink text-[13px] font-medium text-white hover:bg-ink-2">
                      <Share2 className="size-3.5" aria-hidden="true" /> Paylaş
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
