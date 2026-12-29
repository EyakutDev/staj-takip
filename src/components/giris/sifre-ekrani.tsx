"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { EN_AZ_SIFRE, sifreHatasi } from "@/lib/oturum/sifre-kurali";
import s from "./giris.module.css";
import { FormUstu, ImzaVeKase, istekGonder, Sahne, SifreSatiri, useSahne } from "./sahne";

/** E-postadaki bağlantıdan açılan ekran: kişi kendi şifresini belirler ve içeri girer. */
export function SifreEkrani({ anahtar, ad, eposta, numara, yeni }: { anahtar: string; ad: string; eposta: string; numara?: string; yeni: boolean }) {
  const { kok, mesgul, mesgulRef, kilitle, hareket, selam, iceriAl } = useSahne();
  const [hata, setHata] = useState<string>();
  const ilk = useRef<HTMLInputElement>(null);
  const tekrar = useRef<HTMLInputElement>(null);

  async function kaydet(e: React.FormEvent) {
    e.preventDefault();
    if (mesgulRef.current) return;
    const sifre = ilk.current!.value;
    const kural = sifreHatasi(sifre, [eposta, numara]);
    if (kural) { setHata(kural); return ilk.current!.focus(); }
    if (sifre !== tekrar.current!.value) { setHata("İki şifre aynı değil. Yeniden yaz."); return tekrar.current!.focus(); }
    kilitle(true);
    setHata(undefined);
    const h = hareket();
    const [{ govde }] = await Promise.all([
      istekGonder<{ hedef: string; ad: string }>("/sifre/belirle", { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ k: anahtar, sifre }) }),
      h.imzala(eposta),
    ]);
    if (govde.hedef) return iceriAl(govde.hedef, govde.ad ?? ad);
    setHata(govde.hata);
    await h.imzayiSil();
    kilitle(false);
  }

  return (
    <Sahne kok={kok} baslik={["Merhaba", ad]} altsoz={yeni ? "Hesabın için bir şifre belirle." : "Yeni şifreni belirle."} selam={selam}>
      <div data-p="esinti">
        <div className={clsx(s.kagit, mesgul && s.duz)} data-p="kagit">
          <form onSubmit={kaydet} noValidate className={s.yuz}>
            <FormUstu ad="Şifre formu" bolum={eposta} />
            <input type="hidden" autoComplete="username" value={eposta} readOnly />
            <SifreSatiri etiket={`Yeni şifresi, en az ${EN_AZ_SIFRE} karakter`} ad="yeni" tamamla="new-password" aciklayan="sifre-hata" girdi={ilk} degisti={() => setHata(undefined)} />
            <SifreSatiri etiket="Yeni şifresi, tekrar" ad="tekrar" tamamla="new-password" aciklayan="sifre-hata" girdi={tekrar} degisti={() => setHata(undefined)} />
            <p id="sifre-hata" className={s.not} aria-live="polite">{hata}</p>
            <ImzaVeKase />
            <button className={s.dugme} disabled={mesgul}>Kaydet ve gir</button>
          </form>
        </div>
      </div>
    </Sahne>
  );
}

/** Bağlantı kullanılmış, süresi dolmuş ya da bozuk. */
export function BaglantiGecersiz() {
  const { kok } = useSahne();
  return (
    <Sahne kok={kok} baslik={["Süresi", "dolmuş."]} altsoz="Bu bağlantı artık çalışmıyor.">
      <div data-p="esinti">
        <div className={s.kagit} data-p="kagit">
          <div className={s.yuz}>
            <h2 className={s.kagitBaslik}>Yeni bir bağlantı al</h2>
            <p className={s.kagitMetin}>
              Şifre bağlantısı bir kez kullanılır ve süresi sınırlıdır. Giriş ekranında “Şifremi unuttum” deyip
              yenisini isteyebilirsin. Şifreni zaten belirlediysen doğrudan girebilirsin.
            </p>
            {/* Tam sayfa yükleme: adresteki eski anahtar geride kalsın. */}
            <button type="button" className={s.dugme} onClick={() => location.replace("/")}>Girişe git</button>
          </div>
        </div>
      </div>
    </Sahne>
  );
}
