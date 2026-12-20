"use client";

import clsx from "clsx";
import { useId, useState, type FormEvent } from "react";
import { Buton, Chip, Panel, PanelBaslik } from "@/components/ui";
import { tarihYaz } from "@/components/ui";
import { firmaDegerAnahtari, FIRMA_NOTU_EN_FAZLA, type firmaKarsilastirmasi, type FirmaKaydi, type FirmaOnaylari } from "@/lib/domain/firmalar";
import { useFirmaKaydiKaynagi } from "./firma-kaydi";

/** `kayit` verilirse (veritabanı) notlar sunucuya, verilmezse tarayıcıya kaydedilir. */
export function FirmaNotlari({ firmaId, kayit }: { firmaId: string; kayit?: FirmaKaydi }) {
  const { kayit: { notlar }, notEkle } = useFirmaKaydiKaynagi(firmaId, kayit);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [acik, setAcik] = useState(false);
  const [not, setNot] = useState("");
  const [hata, setHata] = useState("");
  const bolumId = useId();

  async function kaydet(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const metin = not.trim();
    if (!metin || kaydediliyor) return;
    setKaydediliyor(true);
    const sorun = await notEkle(metin);
    setKaydediliyor(false);
    if (sorun) {
      setHata(sorun);
      return;
    }
    setHata("");
    setNot("");
    setAcik(false);
  }

  return (
    <>
      {notlar.length > 0 && (
        <ul aria-label="Firma notları" className="mb-1 w-full space-y-2 text-[13px]">
          {notlar.map((n, i) => (
            <li key={i} className="rounded-xl bg-surface px-3 py-2 whitespace-pre-wrap wrap-anywhere">
              {n.metin}
              {n.yazan && n.tarih && <span className="mt-1 block text-[11px] text-ink-5">{n.yazan} · {tarihYaz(n.tarih.slice(0, 10))}</span>}
            </li>
          ))}
        </ul>
      )}
      <Buton type="button" aria-expanded={acik} aria-controls={bolumId} onClick={() => setAcik(!acik)}>Firmaya not ekle</Buton>
      <div id={bolumId} hidden={!acik} className="order-last w-full">
        <form onSubmit={kaydet} className="space-y-2 rounded-[18px] bg-surface p-3">
          <label className="block text-[13px] font-semibold" htmlFor={`${bolumId}-not`}>Firma notu</label>
          <textarea id={`${bolumId}-not`} value={not} onChange={(e) => setNot(e.target.value)} maxLength={FIRMA_NOTU_EN_FAZLA} rows={3}
            className="block w-full rounded-xl bg-card p-2.5 text-sm shadow-edge focus:outline-signal" />
          {hata && <p role="alert" className="text-[13px] text-ember">{hata}</p>}
          <Buton type="submit" varyant="ink" boyut="kucuk" disabled={!not.trim() || kaydediliyor}>
            {kaydediliyor ? "Kaydediliyor…" : "Notu kaydet"}
          </Buton>
        </form>
      </div>
    </>
  );
}

export function FirmaBilgileri({ firmaId, ogrenciler, alanlar, kayit }: {
  firmaId: string;
  kayit?: FirmaKaydi;
  ogrenciler: { id: string; ad: string; donem: string }[];
  alanlar: ReturnType<typeof firmaKarsilastirmasi>;
}) {
  const { kayit: { onaylar }, onayla: onaylariKaydet } = useFirmaKaydiKaynagi(firmaId, kayit);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [secimler, setSecimler] = useState<FirmaOnaylari>({});
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState(false);
  const farkliSayisi = alanlar.filter((a) => a.farkli).length;
  const siraliAlanlar = [...alanlar].sort((a, b) => Number(b.farkli) - Number(a.farkli));
  const degerSec = (alan: (typeof alanlar)[number]) =>
    secimler[alan.madde] ?? (alan.farkli ? onaylar[alan.madde] : alan.secenekler[0]) ?? "";
  const onaylanacak: FirmaOnaylari = Object.fromEntries(alanlar.flatMap((a) => {
    const deger = degerSec(a);
    return a.madde !== 19 && a.secenekler.includes(deger) && deger !== onaylar[a.madde] ? [[a.madde, deger]] : [];
  }));

  async function onayla() {
    setKaydediliyor(true);
    const sorun = await onaylariKaydet(onaylanacak);
    setKaydediliyor(false);
    setHata(!!sorun);
    setMesaj(sorun ?? "Firma bilgileri onaylandı.");
    if (!sorun) setSecimler({});
  }

  return (
    <Panel className="flex min-w-0 flex-col">
      <PanelBaslik baslik="Firma bilgileri" sag={ogrenciler.length > 1 && (
        <Chip ton={farkliSayisi ? "amb" : "ok"}>{farkliSayisi ? `${farkliSayisi} alan farklı` : "Formlar tutarlı"}</Chip>
      )} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 px-5 pb-5">
        {ogrenciler.length === 0 ? <p className="py-4 text-ink-5">Bu firmanın okunmuş EK-1 formu yok.</p> : (
          <>
            <div className="min-h-0 overflow-auto xl:flex-1" tabIndex={0} role="region" aria-label="EK-1 firma alanları karşılaştırması">
              <table className="w-full text-left text-[13px]">
                <thead className="sticky top-0 border-b border-edge bg-card text-ink-5">
                  <tr>
                    <th scope="col" className="min-w-[105px] px-2 py-2 font-medium">Alan</th>
                    {ogrenciler.map((o) => (
                      <th key={o.id} scope="col" className="min-w-[84px] px-2 py-2 font-medium">{o.ad}<span className="block text-[11px]">{o.donem}</span></th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {siraliAlanlar.map((a) => (
                    <tr key={a.madde} className="border-b border-edge align-top">
                      <th scope="row" className="px-2 py-2 font-medium text-ink-3">
                        <span className="text-[11px] text-ink-5">Md. {a.madde}</span>
                        <span className="block">{a.baslik}</span>
                        {onaylar[a.madde] && <span className="text-[11px] text-ok">Onaylı</span>}
                      </th>
                      {!a.farkli && ogrenciler.length > 1 && a.secenekler.length === 1 && a.anahtarlar[0] !== "Belirsiz" ? (
                        <td colSpan={ogrenciler.length} className="px-2 py-2">
                          <Chip ton="ok" className="px-2 py-0.5 text-[11px]">{ogrenciler.length} formda aynı</Chip>
                          <span className="mt-1 block wrap-anywhere">{a.degerler[0]}</span>
                        </td>
                      ) : a.degerler.map((deger, i) => {
                        const anahtar = a.anahtarlar[i];
                        const onayli = anahtar && anahtar === firmaDegerAnahtari(a.madde, onaylar[a.madde] ?? "");
                        return (
                          <td key={ogrenciler[i].id} className="px-2 py-2 wrap-anywhere">
                            <span className={clsx("rounded-md", onayli ? "text-ok" : a.farkli ? "bg-amber-bg text-amber" : "text-ink")}>
                              {anahtar ? deger : "—"}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-auto shrink-0 space-y-2 overflow-y-auto rounded-[20px] bg-surface p-3.5 xl:max-h-[45%]">
              <h4 className="font-semibold">Firma alanlarını bir kez onayla</h4>
              <p className="text-[13px] text-ink-3">Onaylı değerle eşleşen alanlar sonraki formlarda tekrar sorulmaz. Onaylamak istediğin farklı değerleri seç.</p>
              {alanlar.filter((a) => a.farkli && a.madde !== 19).map((a) => (
                <label key={a.madde} className="flex flex-col gap-1 text-[13px] font-medium">
                  {a.baslik}
                  <select value={a.secenekler.includes(degerSec(a)) ? degerSec(a) : ""}
                    onChange={(e) => { setSecimler({ ...secimler, [a.madde]: e.target.value }); setMesaj(""); }}
                    className="min-w-0 rounded-xl bg-card px-2.5 py-1.5 shadow-edge">
                    <option value="">Değer seç</option>
                    {a.secenekler.map((deger) => <option key={deger} value={deger}>{deger}</option>)}
                  </select>
                </label>
              ))}
              <Buton type="button" varyant="ink" disabled={Object.keys(onaylanacak).length === 0 || kaydediliyor} onClick={onayla} className="w-full">
                Firma bilgilerini onayla
              </Buton>
              {mesaj && <p role={hata ? "alert" : "status"} className={clsx("text-[13px]", hata ? "text-ember" : "text-ok")}>{mesaj}</p>}
            </div>
          </>
        )}
      </div>
    </Panel>
  );
}
