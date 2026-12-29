"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Buton, EtiketliGirdi } from "@/components/ui";
import { EN_AZ_SIFRE, sifreHatasi } from "@/lib/oturum/sifre-kurali";
import { apiIste } from "@/lib/sunucu/api-iste";

function Sonuc({ metin, hata }: { metin?: string; hata?: boolean }) {
  return <p role={hata ? "alert" : "status"} className={clsx("text-[13px] empty:hidden", hata ? "text-ember" : "text-ok")}>{metin}</p>;
}

export function SifreFormu({ eposta, numara }: { eposta: string; numara?: string }) {
  const [sonuc, setSonuc] = useState<{ metin: string; hata?: boolean }>();
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const al = (ad: string) => String(new FormData(form).get(ad) ?? "");
    const odakla = (ad: string) => (form.elements.namedItem(ad) as HTMLInputElement).focus();
    const [eski, yeni] = [al("eski"), al("yeni")];
    const kural = !eski ? ["eski", "Şimdiki şifreni yaz."] : sifreHatasi(yeni, [eposta, numara]) ? ["yeni", sifreHatasi(yeni, [eposta, numara])!]
      : yeni !== al("tekrar") ? ["tekrar", "İki yeni şifre aynı değil."] : undefined;
    if (kural) {
      setSonuc({ metin: kural[1], hata: true });
      return odakla(kural[0]);
    }
    setBekliyor(true);
    setSonuc(undefined);
    const y = await apiIste<{ alan?: string }>("/api/hesap/sifre", "POST", { eski, yeni });
    setBekliyor(false);
    if (y.hata) {
      setSonuc({ metin: y.hata, hata: true });
      return y.alan && odakla(y.alan);
    }
    form.reset();
    setSonuc({ metin: "Şifren değişti. Öteki cihazlardaki oturumların kapandı." });
  }

  return (
    <form onSubmit={gonder} noValidate className="grid gap-2.5 px-[22px] pb-5">
      <input type="hidden" autoComplete="username" value={eposta} readOnly />
      <EtiketliGirdi etiket="Şimdiki şifren" name="eski" type="password" autoComplete="current-password" maxLength={200} />
      <EtiketliGirdi etiket={`Yeni şifren, en az ${EN_AZ_SIFRE} karakter`} name="yeni" type="password" autoComplete="new-password" maxLength={200} />
      <EtiketliGirdi etiket="Yeni şifren, tekrar" name="tekrar" type="password" autoComplete="new-password" maxLength={200} />
      <Sonuc {...sonuc} />
      <Buton type="submit" varyant="sig" disabled={bekliyor} className="justify-self-start max-sm:w-full">{bekliyor ? "Kaydediliyor…" : "Şifreyi değiştir"}</Buton>
    </form>
  );
}

/** Öğrencinin cep telefonu: staj belgelerine basılır, öğrenci kendisi günceller. */
export function TelefonFormu({ ilk }: { ilk: string }) {
  const router = useRouter();
  const [telefon, setTelefon] = useState(ilk);
  const [sonuc, setSonuc] = useState<{ metin: string; hata?: boolean }>();
  const [bekliyor, setBekliyor] = useState(false);

  async function gonder(e: FormEvent) {
    e.preventDefault();
    setBekliyor(true);
    const y = await apiIste<{ telefon: string }>("/api/hesap/telefon", "POST", { telefon });
    setBekliyor(false);
    if (y.hata || !y.telefon) return setSonuc({ metin: y.hata ?? "Kaydedilemedi.", hata: true });
    setTelefon(y.telefon);
    setSonuc({ metin: "Telefonun kaydedildi. Belgelerine bu numara yazılacak." });
    router.refresh();
  }

  return (
    <form onSubmit={gonder} noValidate className="grid gap-2 border-t border-edge px-[22px] py-4">
      <div className="flex items-center gap-2.5">
        <EtiketliGirdi etiket="Cep telefonun" type="tel" autoComplete="tel" maxLength={30} value={telefon} placeholder="0500 000 00 00"
          onChange={(e) => { setTelefon(e.target.value); setSonuc(undefined); }} className="min-w-0 flex-1" />
        <Buton type="submit" disabled={bekliyor || !telefon.trim() || telefon === ilk}>Kaydet</Buton>
      </div>
      <Sonuc {...sonuc} />
    </form>
  );
}
