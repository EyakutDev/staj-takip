"use client";

import { useState } from "react";
import { CheckCircle2, FileSpreadsheet, Mail, Send } from "lucide-react";
import { Buton, Kart, KartBaslik, Rozet, tarihYaz } from "@/components/ui";
import type { Basvuru, SigortaGonderimi } from "@/lib/domain/types";

export function TopluGonderim({
  hazir,
  gecmis,
  varsayilanAlici,
}: {
  hazir: Basvuru[];
  gecmis: SigortaGonderimi[];
  varsayilanAlici: string;
}) {
  const [secili, setSecili] = useState<Set<string>>(new Set(hazir.map((b) => b.id)));
  const [gonderildi, setGonderildi] = useState<string[]>([]);
  const [sonGonderim, setSonGonderim] = useState<string | null>(null);
  const bekleyen = hazir.filter((b) => !gonderildi.includes(b.id));
  const secilenler = bekleyen.filter((b) => secili.has(b.id));

  const degistir = (id: string) =>
    setSecili((s) => {
      const y = new Set(s);
      if (y.has(id)) y.delete(id);
      else y.add(id);
      return y;
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Kart>
          <KartBaslik
            baslik="Gönderime hazır öğrenciler"
            aciklama="Evrakı tamamlanmış ve komisyon onayı almış başvurular"
            sag={<Rozet ton="mavi">{secilenler.length} seçili</Rozet>}
          />
          {bekleyen.length === 0 ? (
            <p className="flex items-center justify-center gap-2 px-5 py-10 text-sm text-emerald-700">
              <CheckCircle2 className="size-4" /> Bekleyen öğrenci kalmadı.
            </p>
          ) : (
            <div className="overflow-x-auto">
              {/* Excel önizlemesi: büroya gidecek dosyanın sütunları */}
              <table className="w-full text-sm">
                <thead className="bg-zemin text-left text-xs text-soluk">
                  <tr>
                    <th className="w-10 px-4 py-2.5" />
                    <th className="px-3 py-2.5 font-medium">Öğrenci No</th>
                    <th className="px-3 py-2.5 font-medium">Ad Soyad</th>
                    <th className="px-3 py-2.5 font-medium">Firma</th>
                    <th className="px-3 py-2.5 font-medium">Başlangıç</th>
                    <th className="px-3 py-2.5 font-medium">Bitiş</th>
                    <th className="px-3 py-2.5 font-medium">Ücret</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cizgi font-mono text-xs">
                  {bekleyen.map((b) => (
                    <tr key={b.id} className={secili.has(b.id) ? "" : "opacity-40"}>
                      <td className="px-4 py-2.5">
                        <input
                          type="checkbox"
                          checked={secili.has(b.id)}
                          onChange={() => degistir(b.id)}
                          className="size-4 accent-vurgu-600"
                          aria-label={`${b.ogrenci.ad} seç`}
                        />
                      </td>
                      <td className="px-3 py-2.5">{b.ogrenci.numara}</td>
                      <td className="px-3 py-2.5 font-sans">
                        {b.ogrenci.ad} {b.ogrenci.soyad}
                      </td>
                      <td className="px-3 py-2.5 font-sans">{b.firma}</td>
                      <td className="px-3 py-2.5">{b.baslangic}</td>
                      <td className="px-3 py-2.5">{b.bitis}</td>
                      <td className="px-3 py-2.5 font-sans">{b.ucretli ? "Evet" : "Hayır"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Kart>

        <Kart>
          <KartBaslik baslik="Gönderim geçmişi" aciklama="Aynı öğrenci ikinci kez gönderilmez" />
          <ul className="divide-y divide-cizgi">
            {sonGonderim && (
              <GecmisSatiri tarih={sonGonderim} alici={varsayilanAlici} sayi={gonderildi.length} yeni />
            )}
            {gecmis.map((g) => (
              <GecmisSatiri key={g.id} tarih={g.tarih} alici={g.alici} sayi={g.ogrenciSayisi} />
            ))}
          </ul>
        </Kart>
      </div>

      <Kart className="lg:sticky lg:top-20 lg:self-start">
        <KartBaslik baslik="Gönderim özeti" />
        <dl className="space-y-3 p-5 text-sm">
          <div className="flex justify-between">
            <dt className="text-soluk">Alıcı</dt>
            <dd className="font-medium">{varsayilanAlici}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-soluk">Öğrenci</dt>
            <dd className="font-medium">{secilenler.length}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-soluk">Ek</dt>
            <dd className="flex items-center gap-1 font-medium">
              <FileSpreadsheet className="size-4 text-emerald-600" /> sigorta_[gönderim-tarihi].xlsx
            </dd>
          </div>
          <p className="text-xs text-soluk">Alıcı adresi Ayarlar sayfasından değiştirilebilir.</p>
        </dl>
        <div className="border-t border-cizgi p-5">
          <Buton
            className="w-full"
            disabled={secilenler.length === 0}
            onClick={() => {
              setGonderildi((g) => [...g, ...secilenler.map((b) => b.id)]);
              setSonGonderim(new Date().toISOString());
            }}
          >
            <Send className="size-4" /> {secilenler.length} öğrenciyi büroya gönder
          </Buton>
          <p className="mt-2 text-center text-[11px] text-soluk">Öğrencilere “Büroya iletildi” bildirimi gider.</p>
        </div>
      </Kart>
    </div>
  );
}

function GecmisSatiri({ tarih, alici, sayi, yeni }: { tarih: string; alici: string; sayi: number; yeni?: boolean }) {
  return (
    <li className="flex items-center gap-3 px-5 py-3 text-sm">
      <Mail className="size-4 text-soluk" />
      <span className="flex-1">
        {sayi} öğrenci · <span className="text-soluk">{alici}</span>
      </span>
      {yeni && <Rozet ton="yesil">Az önce</Rozet>}
      <span className="text-xs text-soluk">{tarihYaz(tarih, true)}</span>
    </li>
  );
}
