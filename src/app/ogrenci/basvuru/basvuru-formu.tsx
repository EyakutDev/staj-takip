"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";
import { CheckCircle2, CircleAlert, Download, OctagonX, Paperclip, Send, Upload } from "lucide-react";
import { Buton, Kart, KartBaslik } from "@/components/ui";
import {
  BELGE_ETIKETLERI,
  RESMI_TATILLER_2027,
  STAJ_KURALLARI,
  gerekliBasvuruBelgeleri,
} from "@/lib/config/staj-kurallari";
import { basvuruOnKontrol, gonderimEngelliMi, isGunuSay } from "@/lib/domain/kurallar";
import type { BelgeTuru } from "@/lib/domain/types";

export function BasvuruFormu() {
  const [form, setForm] = useState({
    ad: "Elif",
    soyad: "Kaya",
    numara: "202313709012",
    tcKimlik: "10000000146",
    telefon: "0500 000 00 01",
    firma: "Kuzey Yazılım A.Ş.",
    firmaSehir: "Balıkesir",
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: true,
  });
  const [dosyalar, setDosyalar] = useState<Partial<Record<BelgeTuru, string>>>({
    BASVURU_FORMU: "staj_basvuru_formu.pdf",
  });
  const [aciklama, setAciklama] = useState("");
  const [gonderildi, setGonderildi] = useState(false);

  const gerekli = gerekliBasvuruBelgeleri(form.ucretli);
  const bulgular = useMemo(
    () =>
      basvuruOnKontrol({
        ...form,
        yuklenenBelgeler: Object.keys(dosyalar) as BelgeTuru[],
        tatiller: RESMI_TATILLER_2027,
      }),
    [form, dosyalar],
  );
  const engelli = gonderimEngelliMi(bulgular);
  const uyariVar = bulgular.some((b) => b.siddet === "UYARI");
  const gonderilebilir = !engelli && (!uyariVar || aciklama.trim().length >= 10);
  const isGunu =
    form.baslangic && form.bitis && form.bitis >= form.baslangic
      ? isGunuSay(form.baslangic, form.bitis, RESMI_TATILLER_2027)
      : null;

  const guncelle = (alan: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [alan]: e.target.value }));

  if (gonderildi) {
    return (
      <Kart className="mx-auto max-w-lg px-8 py-12 text-center">
        <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
        <h2 className="mt-4 text-lg font-semibold">Başvurun gönderildi</h2>
        <p className="mt-2 text-sm text-soluk">
          Komisyon incelemeye aldığında ve karar verdiğinde bildirim alacaksın.
          {uyariVar && " Yazdığın açıklama komisyona iletildi; belgen manuel incelenecek."}
        </p>
        <Buton varyant="ikincil" className="mt-6" onClick={() => setGonderildi(false)}>
          Forma dön (demo)
        </Buton>
      </Kart>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Kart>
          <KartBaslik
            baslik="1. Kişisel bilgiler"
            aciklama="Öğrenci bilgi sisteminden otomatik gelecek (şimdilik elle)"
          />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Alan etiket="Ad" value={form.ad} onChange={guncelle("ad")} />
            <Alan etiket="Soyad" value={form.soyad} onChange={guncelle("soyad")} />
            <Alan etiket="Öğrenci numarası" value={form.numara} onChange={guncelle("numara")} />
            <Alan etiket="T.C. kimlik no" value={form.tcKimlik} onChange={guncelle("tcKimlik")} hata={bulgular.some((b) => b.alan === "tcKimlik")} />
            <Alan etiket="Telefon" value={form.telefon} onChange={guncelle("telefon")} hata={bulgular.some((b) => b.alan === "telefon")} />
          </div>
        </Kart>

        <Kart>
          <KartBaslik baslik="2. Staj bilgileri" aciklama="Kurallar fakültenin staj yönergesine göre kontrol edilir" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Alan etiket="Firma adı" value={form.firma} onChange={guncelle("firma")} />
            <Alan etiket="Şehir" value={form.firmaSehir} onChange={guncelle("firmaSehir")} />
            <Alan etiket="Başlangıç" type="date" value={form.baslangic} onChange={guncelle("baslangic")} />
            <Alan
              etiket="Bitiş"
              type="date"
              value={form.bitis}
              onChange={guncelle("bitis")}
              hata={bulgular.some((b) => b.alan === "bitis")}
              ipucu={isGunu !== null ? `${isGunu} iş günü (hafta sonu ve resmî tatiller hariç)` : undefined}
            />
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-xs font-medium text-soluk">Stajda ücret alacak mısın?</legend>
              <div className="inline-flex rounded-lg border border-cizgi p-1">
                {[
                  { deger: false, etiket: "Ücretsiz" },
                  { deger: true, etiket: "Ücretli" },
                ].map((s) => (
                  <button
                    key={s.etiket}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, ucretli: s.deger }))}
                    className={clsx(
                      "rounded-md px-4 py-1.5 text-sm",
                      form.ucretli === s.deger ? "bg-vurgu-600 text-white" : "text-soluk hover:text-metin",
                    )}
                  >
                    {s.etiket}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-soluk">
                Ücretli stajda <strong>Ek 2 · Ücret formu</strong> da gerekir ({gerekli.length} belge).
              </p>
            </fieldset>
          </div>
        </Kart>

        <Kart>
          <KartBaslik
            baslik="3. Belgeler"
            aciklama={`Güncel form sürümü: ${STAJ_KURALLARI.guncelFormSurumu}`}
            sag={
              <a className="inline-flex items-center gap-1 text-xs font-medium text-vurgu-700" href="#">
                <Download className="size-3.5" /> Boş şablonları indir
              </a>
            }
          />
          <ul className="divide-y divide-cizgi">
            {gerekli.map((tur) => (
              <li key={tur} className="flex items-center gap-3 px-5 py-3.5">
                <Paperclip className="size-4 text-soluk" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{BELGE_ETIKETLERI[tur]}</p>
                  <p className="text-xs text-soluk">{dosyalar[tur] ?? "PDF, JPG veya XLSX · en fazla 10 MB"}</p>
                </div>
                <label className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg border border-cizgi px-3 text-xs font-medium hover:bg-zemin">
                  <Upload className="size-3.5" />
                  {dosyalar[tur] ? "Değiştir" : "Yükle"}
                  <input
                    type="file"
                    className="sr-only"
                    onChange={(e) => {
                      const ad = e.target.files?.[0]?.name;
                      if (ad) setDosyalar((d) => ({ ...d, [tur]: ad }));
                    }}
                  />
                </label>
              </li>
            ))}
          </ul>
        </Kart>
      </div>

      {/* Canlı ön kontrol paneli */}
      <div className="lg:sticky lg:top-20 lg:self-start">
        <Kart>
          <KartBaslik baslik="Ön kontrol" aciklama="Göndermeden önce sistemin gördükleri" />
          <div className="space-y-2 p-5">
            {bulgular.length === 0 && (
              <p className="flex items-center gap-2 text-sm text-emerald-700">
                <CheckCircle2 className="size-4" /> Her şey hazır görünüyor.
              </p>
            )}
            {bulgular.map((b) => (
              <div
                key={b.kod + b.alan}
                className={clsx(
                  "flex gap-2 rounded-lg p-3 text-xs",
                  b.siddet === "ENGEL" ? "bg-red-50 text-red-800" : "bg-orange-50 text-orange-800",
                )}
              >
                {b.siddet === "ENGEL" ? <OctagonX className="size-4 shrink-0" /> : <CircleAlert className="size-4 shrink-0" />}
                {b.mesaj}
              </div>
            ))}
            <p className="pt-1 text-[11px] text-soluk">
              İmza ve kaşe kontrolü belge yüklendikten sonra yapay zekâ ile yapılacak (sonraki faz).
            </p>
          </div>

          {!engelli && uyariVar && (
            <div className="border-t border-cizgi p-5">
              <label className="text-xs font-medium" htmlFor="aciklama">
                Uyarılara rağmen belgelerin doğruysa komisyona açıkla
              </label>
              <textarea
                id="aciklama"
                rows={3}
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Ör. İmzam var, kaşenin altında kalıyor."
                className="mt-2 w-full rounded-lg border border-cizgi p-2.5 text-sm outline-none focus:border-vurgu-500"
              />
            </div>
          )}

          <div className="border-t border-cizgi p-5">
            <Buton className="w-full" disabled={!gonderilebilir} onClick={() => setGonderildi(true)}>
              <Send className="size-4" />
              {uyariVar && !engelli ? "Açıklamayla incelemeye gönder" : "Başvuruyu gönder"}
            </Buton>
            {engelli && <p className="mt-2 text-center text-xs text-red-700">Kırmızı maddeler düzeltilmeden gönderilemez.</p>}
            <Buton varyant="hayalet" className="mt-2 w-full">Taslak olarak kaydet</Buton>
          </div>
        </Kart>
      </div>
    </div>
  );
}

function Alan({
  etiket,
  hata,
  ipucu,
  ...p
}: React.ComponentProps<"input"> & { etiket: string; hata?: boolean; ipucu?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-soluk">{etiket}</span>
      <input
        className={clsx(
          "h-10 w-full rounded-lg border bg-yuzey px-3 text-sm outline-none transition focus:border-vurgu-500 focus:ring-2 focus:ring-vurgu-100",
          hata ? "border-orange-300" : "border-cizgi",
        )}
        {...p}
      />
      {ipucu && <span className="mt-1 block text-[11px] text-soluk">{ipucu}</span>}
    </label>
  );
}
