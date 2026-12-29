"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Check, CheckCircle2, Download } from "lucide-react";
import { Buton, Chip, Panel } from "@/components/ui";
import { KaydirarakOnayla, Toast, type ToastIcerik } from "@/components/ui/etkilesim";
import type { Basvuru, SigortaGonderimi } from "@/lib/domain/types";
import { sigortaDosyaAdi } from "@/lib/sigorta/dosya-adi";

const degismez = () => () => {};
/** Bugünün tarihi, Türkiye saatiyle (UTC+3, yaz saati yok). */
const turkiyeGunu = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);

const kisa = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Sol panel: onaylanan ve büroya iletilmeyen öğrencilerin listesi (Excel önizlemesi) ve
 * "kaydırarak gönder". Gönderilen öğrenci listeden düşer; aynı öğrenci iki kez gönderilmez.
 * Veritabanı varsa gönderim sunucuda yapılır (`/api/sigorta`: Excel + Mailpit e-postası);
 * yoksa eski tarayıcı içi demo davranışı sürer.
 */
export function TopluGonderim({
  hazir,
  alici,
  bugun,
  canli,
}: {
  hazir: Basvuru[];
  gecmis: SigortaGonderimi[];
  alici: string;
  bugun: string;
  canli: boolean;
}) {
  const router = useRouter();
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [secili, setSecili] = useState<Set<string>>(new Set(hazir.map((b) => b.id)));
  const [gonderilen, setGonderilen] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastIcerik | null>(null);
  const [gonderimNo, setGonderimNo] = useState(0);
  /** E-posta yerine listeyi büroya kendisi iletecek (e-posta sunucusu yokken de süreç yürür). */
  const [kendim, setKendim] = useState(false);
  const kapat = useCallback(() => setToast(null), []);

  const bekleyen = hazir.filter((b) => !gonderilen.has(b.id));
  const secilenler = bekleyen.filter((b) => secili.has(b.id));
  // Canlı gönderimde dosya, gönderildiği günün (Türkiye saati) adını taşır; demo, demo gününü.
  // Ön çizimde (sunucu) demo günü, tarayıcıda gerçek gün; Date.now ön çizime girmesin.
  const gercekGun = useSyncExternalStore(degismez, turkiyeGunu, () => bugun);
  const dosya = sigortaDosyaAdi(canli ? gercekGun : bugun);

  function degistir(id: string) {
    const y = new Set(secili);
    if (y.has(id)) y.delete(id);
    else y.add(id);
    setSecili(y);
    const n = bekleyen.filter((b) => y.has(b.id)).length;
    setToast({ baslik: "Liste hazırlandı", alt: `${n} öğrenci · Excel önizlemesi tabloda` });
  }

  const excelAdresi = `/api/sigorta/excel?${new URLSearchParams(secilenler.map((b) => ["basvuru", b.id]))}`;

  async function gonder(elden = false) {
    const idler = secilenler.map((b) => b.id);
    if (!canli) {
      setGonderilen(new Set([...gonderilen, ...idler]));
      setToast({ baslik: `${idler.length} öğrenci büroya gönderildi`, alt: `${dosya} → ${alici} (demo)` });
    } else {
      setGonderiliyor(true);
      try {
        const yanit = await fetch("/api/sigorta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ basvurular: idler, elden }),
        });
        const veri = (await yanit.json().catch(() => ({}))) as { hata?: string; dosyaAdi?: string; alici?: string };
        if (yanit.ok) {
          setGonderilen(new Set([...gonderilen, ...idler]));
          setKendim(false);
          setToast(elden ? { baslik: `${idler.length} öğrenci iletildi olarak işaretlendi`, alt: "Öğrencilere bildirim gitti" }
            : { baslik: `${idler.length} öğrenci büroya gönderildi`, alt: `${veri.dosyaAdi ?? dosya} → ${veri.alici ?? alici}` });
        } else {
          setToast({ baslik: "Gönderilemedi", alt: veri.hata ?? "Tekrar dene.", hata: true });
          if (yanit.status === 502) setKendim(true);
        }
        router.refresh();
      } catch {
        setToast({ baslik: "Gönderilemedi", alt: "Sunucuya ulaşılamadı. Tekrar dene.", hata: true });
      } finally {
        setGonderiliyor(false);
      }
    }
    // Kaydırıcı bir sonraki gönderim için sıfırlansın.
    setTimeout(() => setGonderimNo((x) => x + 1), 1200);
  }

  return (
    <Panel className="flex min-h-[560px] flex-col px-4 py-5 sm:px-[22px]">
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="font-semibold">Gönderilecek liste</h2>
        <Chip ton="sig">{secilenler.length} seçili</Chip>
        {canli && secilenler.length > 0 ? (
          <a
            href={excelAdresi}
            download={dosya}
            title="Göndermeden önce Excel'i indir"
            className="min-w-0 wrap-anywhere sm:ml-auto inline-flex items-center gap-1.5 font-mono text-[13px] text-ink-3 hover:text-ink"
          >
            <Download className="size-3.5" aria-hidden="true" />
            {dosya}
          </a>
        ) : (
          <span className="wrap-anywhere sm:ml-auto font-mono text-[13px] text-ink-5">{dosya}</span>
        )}
      </div>

      {bekleyen.length === 0 ? (
        <p className="flex flex-1 items-center justify-center gap-2 text-ok">
          <CheckCircle2 className="size-4" /> Büroya iletilmeyen öğrenci kalmadı.
        </p>
      ) : (
        <div className="mt-4 flex-1 overflow-x-auto">
          <table aria-label="Gönderilecek öğrenciler" className="max-md:block w-full border-separate border-spacing-y-1.5 text-[14px]">
            <thead className="max-md:sr-only">
              <tr className="text-left text-[12.5px] text-ink-5">
                <th className="w-11" />
                <th className="px-2 font-medium">Öğrenci</th>
                <th className="px-2 font-medium">Numara</th>
                <th className="px-2 font-medium">Firma</th>
                <th className="px-2 font-medium">Tarih</th>
                <th className="px-2 text-center font-medium">Ücret</th>
              </tr>
            </thead>
            <tbody className="max-md:grid max-md:gap-2">
              {bekleyen.map((b) => {
                const s = secili.has(b.id);
                return (
                  <tr key={b.id} className={clsx("bg-surface max-md:grid max-md:grid-cols-[44px_minmax(0,1fr)] max-md:items-center max-md:gap-y-1 max-md:rounded-2xl max-md:p-3 max-md:wrap-anywhere md:[&>td:first-child]:rounded-l-full md:[&>td:last-child]:rounded-r-full", !s && "text-ink-5")}>
                    <td className="max-md:row-span-2 md:py-2.5 md:pl-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={s}
                        aria-label={`${b.ogrenci.ad} ${b.ogrenci.soyad} listeye`}
                        onClick={() => degistir(b.id)}
                        className={clsx(
                          "relative grid size-[22px] max-md:mx-auto max-md:after:absolute max-md:after:-inset-[11px] place-items-center rounded-[7px]",
                          s ? "bg-ink text-white" : "bg-card shadow-[inset_0_0_0_1.5px_var(--ink-5)]",
                        )}
                      >
                        {s && <Check className="size-3.5" strokeWidth={3} />}
                      </button>
                    </td>
                    <td className="px-2 font-semibold">
                      {b.ogrenci.ad} {b.ogrenci.soyad}
                    </td>
                    <td className="px-2 font-mono text-[13px]">{b.ogrenci.numara}</td>
                    <td className="px-2 max-md:col-span-2 max-md:mt-1 max-md:border-t max-md:border-edge max-md:pt-2">{b.firma}</td>
                    <td className="px-2 max-md:col-span-2 md:whitespace-nowrap">
                      {kisa(b.baslangic)} – {kisa(b.bitis)}
                    </td>
                    <td className="px-2 max-md:col-span-2 md:text-center">
                      <span className="text-ink-3 md:hidden">Ücretli staj · </span>
                      {b.ucretli ? <Chip ton="ok">Evet</Chip> : <span className="text-[13px] text-ink-5">Hayır</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mb-3 mt-4 wrap-anywhere text-[13px] text-ink-3">
        Liste staj bürosuna ({alici}) e-postayla gider{canli ? " (deneme sürümünde gerçek büroya ulaşmaz)" : ""}. Gönderdikten sonra öğrencilere bildirim düşer ve bu
        işlem geri alınamaz.
      </p>
      <KaydirarakOnayla
        key={gonderimNo}
        devreDisi={secilenler.length === 0 || gonderiliyor}
        etiket={
          gonderiliyor ? "Gönderiliyor…"
            : secilenler.length ? `Kaydırarak ${secilenler.length} öğrenciyi büroya gönder →` : "Gönderilecek öğrenci seçilmedi"
        }
        onayla={() => gonder()}
      />
      {canli && secilenler.length > 0 && (kendim ? (
        <div className="mt-3 rounded-[20px] bg-surface p-4">
          <p className="text-[13px] text-ink-3">
            Excel’i indir, büroya kendin ilet, sonra burada işaretle. Öğrencilere yine bildirim düşer; bu işlem geri alınamaz.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={excelAdresi} download={dosya}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-edge hover:bg-surface-2">
              <Download className="size-4" aria-hidden="true" /> Excel’i indir
            </a>
            <Buton varyant="sig" disabled={gonderiliyor} onClick={() => gonder(true)}>{secilenler.length} öğrenciyi iletildi işaretle</Buton>
            <Buton disabled={gonderiliyor} onClick={() => setKendim(false)}>Vazgeç</Buton>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => setKendim(true)} className="mt-2 min-h-10 self-center px-3 text-[13px] font-semibold text-signal">
          E-posta yerine kendim ileteceğim
        </button>
      ))}
      <Toast icerik={toast} kapat={kapat} />
    </Panel>
  );
}
