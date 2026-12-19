"use client";

import clsx from "clsx";
import { useCallback, useState } from "react";
import { Check, CheckCircle2 } from "lucide-react";
import { Chip, Panel } from "@/components/ui";
import { KaydirarakOnayla, Toast, type ToastIcerik } from "@/components/ui/etkilesim";
import type { Basvuru, SigortaGonderimi } from "@/lib/domain/types";

const kisa = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * Sol panel: onaylanan ve büroya iletilmeyen öğrencilerin listesi (Excel önizlemesi) ve
 * "kaydırarak gönder". Gönderilen öğrenci listeden düşer; aynı öğrenci iki kez gönderilmez.
 */
export function TopluGonderim({
  hazir,
  alici,
  bugun,
}: {
  hazir: Basvuru[];
  gecmis: SigortaGonderimi[];
  alici: string;
  bugun: string;
}) {
  const [secili, setSecili] = useState<Set<string>>(new Set(hazir.map((b) => b.id)));
  const [gonderilen, setGonderilen] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<ToastIcerik | null>(null);
  const [gonderimNo, setGonderimNo] = useState(0);
  const kapat = useCallback(() => setToast(null), []);

  const bekleyen = hazir.filter((b) => !gonderilen.has(b.id));
  const secilenler = bekleyen.filter((b) => secili.has(b.id));
  const dosya = `sigorta_${bugun}.xlsx`;

  function degistir(id: string) {
    const y = new Set(secili);
    if (y.has(id)) y.delete(id);
    else y.add(id);
    setSecili(y);
    const n = bekleyen.filter((b) => y.has(b.id)).length;
    setToast({ baslik: "Liste hazırlandı", alt: `${n} öğrenci · Excel önizlemesi tabloda` });
  }

  function gonder() {
    setGonderilen(new Set([...gonderilen, ...secilenler.map((b) => b.id)]));
    setToast({ baslik: `${secilenler.length} öğrenci büroya gönderildi`, alt: `${dosya} → ${alici} (demo)` });
    // Kaydırıcı bir sonraki gönderim için sıfırlansın.
    setTimeout(() => setGonderimNo((x) => x + 1), 1200);
  }

  return (
    <Panel className="flex min-h-[560px] flex-col px-[22px] py-5">
      <div className="flex items-center gap-2.5">
        <h2 className="font-semibold">Gönderilecek liste</h2>
        <Chip ton="sig">{secilenler.length} seçili</Chip>
        <span className="ml-auto font-mono text-[13px] text-ink-5">{dosya}</span>
      </div>

      {bekleyen.length === 0 ? (
        <p className="flex flex-1 items-center justify-center gap-2 text-ok">
          <CheckCircle2 className="size-4" /> Büroya iletilmeyen öğrenci kalmadı.
        </p>
      ) : (
        <div className="mt-4 flex-1 overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1.5 text-[14px]">
            <thead>
              <tr className="text-left text-[12.5px] text-ink-5">
                <th className="w-11" />
                <th className="px-2 font-medium">Öğrenci</th>
                <th className="px-2 font-medium">Numara</th>
                <th className="px-2 font-medium">Firma</th>
                <th className="px-2 font-medium">Tarih</th>
                <th className="px-2 text-center font-medium">Ücret</th>
              </tr>
            </thead>
            <tbody>
              {bekleyen.map((b) => {
                const s = secili.has(b.id);
                return (
                  <tr key={b.id} className={clsx("bg-surface [&>td:first-child]:rounded-l-full [&>td:last-child]:rounded-r-full", !s && "text-ink-5")}>
                    <td className="py-2.5 pl-2.5">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={s}
                        aria-label={`${b.ogrenci.ad} ${b.ogrenci.soyad} listeye`}
                        onClick={() => degistir(b.id)}
                        className={clsx(
                          "grid size-[22px] place-items-center rounded-[7px]",
                          s ? "bg-ink text-white" : "bg-card shadow-[inset_0_0_0_1.5px_#d6d5d0]",
                        )}
                      >
                        {s && <Check className="size-3.5" strokeWidth={3} />}
                      </button>
                    </td>
                    <td className="px-2 font-semibold">
                      {b.ogrenci.ad} {b.ogrenci.soyad}
                    </td>
                    <td className="px-2 font-mono text-[13px]">{b.ogrenci.numara}</td>
                    <td className="px-2">{b.firma}</td>
                    <td className="whitespace-nowrap px-2">
                      {kisa(b.baslangic)} – {kisa(b.bitis)}
                    </td>
                    <td className="px-2 text-center">
                      {b.ucretli ? <Chip ton="ok">Evet</Chip> : <span className="text-[13px] text-ink-5">Hayır</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mb-3 mt-4 text-[13px] text-ink-3">
        Liste staj bürosuna ({alici}) e-postayla gider. Gönderdikten sonra öğrencilere bildirim düşer ve bu
        işlem geri alınamaz.
      </p>
      <KaydirarakOnayla
        key={gonderimNo}
        devreDisi={secilenler.length === 0}
        etiket={secilenler.length ? `Kaydırarak ${secilenler.length} öğrenciyi büroya gönder →` : "Gönderilecek öğrenci seçilmedi"}
        onayla={gonder}
      />
      <Toast icerik={toast} kapat={kapat} />
    </Panel>
  );
}
