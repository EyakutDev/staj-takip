"use client";

import clsx from "clsx";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { BasvuruPanosu as Pano } from "@/lib/domain/basvuru-donemi";
import { epostaBicimiGecerli } from "@/lib/domain/bicim";
import type { GirisHatasi } from "@/lib/oturum/giris-hatalari";
import { BasvuruPanosu } from "./basvuru-panosu";
import s from "./giris.module.css";
import { bekle } from "./hareket";
import { FormUstu, ImzaVeKase, istekGonder, Sahne, SifreSatiri, useSahne } from "./sahne";

export interface DenemeHesabi {
  id: string;
  /** Sekmenin adı ya da listedeki kişi. */
  etiket: string;
  eposta: string;
  aciklama?: string;
}

const ARKA = {
  ilk: ["Hesabını aç", "Okul e-postanı yaz. Şifreni belirleyeceğin bağlantıyı gönderelim."],
  unuttum: ["Yeni şifre al", "Okul e-postanı yaz. Yeni şifre belirleyeceğin bağlantıyı gönderelim."],
} as const;

/** Giriş ekranı. JavaScript henüz yüklenmediyse formlar düz gönderilir ve aynı işi görür. */
export function GirisEkrani({ pano, sekmeler, otekiler, donus, uyari, bilgi }: {
  pano: Pano;
  sekmeler: DenemeHesabi[];
  otekiler: DenemeHesabi[];
  donus?: string;
  uyari?: string;
  bilgi?: string;
}) {
  const { kok, mesgul, mesgulRef, kilitle, hareket, selam, iceriAl } = useSahne();
  const [hata, setHata] = useState(uyari);
  const [not, setNot] = useState(bilgi);
  const [yuz, setYuz] = useState<"on" | "ilk" | "unuttum">("on");
  const [katli, setKatli] = useState(false);
  const [giden, setGiden] = useState<string>();
  const [hata2, setHata2] = useState<string>();
  const [secili, setSecili] = useState<string>();
  const kim = useRef<HTMLInputElement>(null);
  const sifre = useRef<HTMLInputElement>(null);
  const eposta = useRef<HTMLInputElement>(null);
  const oteki = useRef<HTMLDetailsElement>(null);

  const temizle = () => { setHata(undefined); setNot(undefined); };

  /** İmza çizilirken istek yolda: yanıt çoğu zaman imza bitmeden gelir. */
  async function gonder(alanlar: Record<string, string>, imza: string) {
    kilitle(true);
    temizle();
    const h = hareket();
    const [{ govde }] = await Promise.all([
      istekGonder<{ hedef: string; ad: string; neden: GirisHatasi }>("/giris", {
        headers: { Accept: "application/json" },
        body: new URLSearchParams({ ...alanlar, ...(donus ? { donus } : {}) }),
      }),
      h.imzala(imza),
    ]);
    if (govde.hedef) return iceriAl(govde.hedef, govde.ad ?? "");
    if (govde.neden === "yanlis") {
      await h.yanlis(() => setHata(govde.hata));
      sifre.current!.value = "";
    } else {
      setHata(govde.hata);
      await h.imzayiSil();
    }
    setSecili(undefined);
    kilitle(false);
    if (!alanlar.hesap) sifre.current?.focus();
  }

  function girisYap(e: React.FormEvent) {
    e.preventDefault();
    if (mesgulRef.current) return;
    const k = kim.current!.value.trim();
    const p = sifre.current!.value;
    setNot(undefined);
    if (!k) { setHata("Öğrenci numaranı ya da e-postanı yaz."); return kim.current!.focus(); }
    if (!p) { setHata("Şifreni yaz."); return sifre.current!.focus(); }
    void gonder({ kimlik: k, sifre: p }, k);
  }

  /** Deneme hesabı: form gözün önünde doldurulur, imzalanır. Şifre alanına yazılan yalnızca görüntüdür. */
  async function denemeGir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
    const hesap = [...sekmeler, ...otekiler].find((d) => d.id === id);
    if (!hesap || mesgulRef.current || yuz !== "on") return;
    kilitle(true);
    temizle();
    setSecili(id);
    if (oteki.current) oteki.current.open = false;
    kim.current!.value = sifre.current!.value = "";
    for (const h of hesap.eposta) { kim.current!.value += h; await bekle(16); }
    for (let i = 0; i < 10; i++) { sifre.current!.value += "x"; await bekle(24); }
    await gonder({ hesap: hesap.id }, hesap.eposta);
  }

  async function cevir(hedef: typeof yuz) {
    if (mesgulRef.current) return;
    kilitle(true);
    await hareket().cevir(hedef !== "on", () => flushSync(() => { setYuz(hedef); setHata2(undefined); }));
    kilitle(false);
    if (hedef === "on") return kim.current?.focus({ preventScroll: true });
    if (kim.current!.value.includes("@")) eposta.current!.value = kim.current!.value;
    eposta.current?.focus({ preventScroll: true });
  }

  async function baglantiIste(e: React.FormEvent) {
    e.preventDefault();
    if (mesgulRef.current) return;
    const p = eposta.current!.value.trim();
    if (!epostaBicimiGecerli(p)) {
      setHata2("E-postanı tam yaz, örneğin ad.soyad@ogr.ornek.edu.tr");
      return eposta.current!.focus();
    }
    kilitle(true);
    setHata2(undefined);
    const { govde } = await istekGonder<{ tamam: boolean }>("/giris/baglanti", {
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eposta: p }),
    });
    if (!govde.tamam) {
      setHata2(govde.hata);
      kilitle(false);
      return eposta.current?.focus();
    }
    (document.activeElement as HTMLElement | null)?.blur();
    await hareket().zarfla(() => flushSync(() => setKatli(true)));
    setGiden(p);
    kilitle(false);
  }

  const onde = yuz === "on";
  const [arkaBaslik, arkaMetin] = ARKA[onde ? "ilk" : yuz];

  return (
    <Sahne kok={kok} sol={<BasvuruPanosu pano={pano} />} selam={selam}>
      <div className={s.zarf} data-p="zarf" aria-hidden="true"><div className={s.zarfArka} /></div>
      <div data-p="esinti" className={giden ? s.gizli : undefined} inert={Boolean(giden)}>
        {sekmeler.length > 0 && (
          <div data-p="sekmeler">
            <form action="/giris" method="post" onSubmit={denemeGir} className={s.sekmeler} role="group" aria-label="Deneme hesapları" inert={!onde}>
              {donus && <input type="hidden" name="donus" value={donus} />}
              {sekmeler.map((d) => (
                <button key={d.id} name="hesap" value={d.id} className={clsx(s.sekme, secili === d.id && s.secili)}>{d.etiket}</button>
              ))}
              <small className={s.sekmeEtiketi}>Deneme hesapları</small>
            </form>
          </div>
        )}
        <div className={clsx(s.kagit, mesgul && s.duz)} data-p="kagit">
          <form action="/giris" method="post" onSubmit={girisYap} noValidate className={clsx(s.yuz, !onde && s.gizli)} inert={!onde}>
            <FormUstu ad="Giriş formu" bolum="Giriş yapanın" />
            {donus && <input type="hidden" name="donus" value={donus} />}
            <label className={s.satir}>
              <small>Öğrenci numarası ya da e-postası</small>
              <input ref={kim} name="kimlik" maxLength={200} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-describedby="giris-hata" onChange={temizle} />
            </label>
            <SifreSatiri etiket="Şifresi" ad="sifre" tamamla="current-password" aciklayan="giris-hata" girdi={sifre} degisti={temizle} />
            <p id="giris-hata" className={hata ? s.not : s.bilgi} aria-live="polite">{hata ?? not}</p>
            <ImzaVeKase />
            <button className={s.dugme} disabled={mesgul}>Giriş yap</button>
            <div className={s.alt}>
              <button type="button" onClick={() => cevir("ilk")}>İlk kez giriyorum</button>
              <button type="button" onClick={() => cevir("unuttum")}>Şifremi unuttum</button>
            </div>
            <svg className={clsx(s.kase, s.yanlis)} data-p="yanlis" viewBox="0 0 240 66" aria-hidden="true">
              <g filter="url(#asinma)">
                <rect x="3" y="3" width="234" height="60" rx="5" fill="none" stroke="currentColor" strokeWidth="4.5" />
                <text x="120" y="43" textAnchor="middle" fontSize="27" fontWeight="700" letterSpacing="1.5" fill="currentColor">YANLIŞ ŞİFRE</text>
              </g>
            </svg>
          </form>
          <form onSubmit={baglantiIste} noValidate className={clsx(s.yuz, s.arka, (onde || katli) && s.gizli)} inert={onde || katli}>
            <button type="button" className={s.geri} onClick={() => cevir("on")}>Girişe dön</button>
            <h2 className={s.kagitBaslik}>{arkaBaslik}</h2>
            <p className={s.kagitMetin}>{arkaMetin}</p>
            <label className={s.satir}>
              <small>Okul e-postası</small>
              <input ref={eposta} type="email" maxLength={200} autoComplete="email" aria-describedby="baglanti-hata" onChange={() => setHata2(undefined)} />
            </label>
            <p id="baglanti-hata" className={s.not} aria-live="polite">{hata2}</p>
            <button className={s.dugme} disabled={mesgul}>{mesgul && !onde ? "Gönderiliyor" : "Bağlantıyı gönder"}</button>
          </form>
          <div className={s.katli} data-p="katli" aria-hidden="true"><i /><i /><i /></div>
        </div>
        {otekiler.length > 0 && (
          <details ref={oteki} className={clsx(s.oteki, (!onde || mesgul) && s.gizli)}>
            <summary>Öteki hesaplar</summary>
            <form action="/giris" method="post" onSubmit={denemeGir}>
              {otekiler.map((d) => <button key={d.id} name="hesap" value={d.id}>{d.etiket}<small>{d.aciklama}</small></button>)}
            </form>
          </details>
        )}
      </div>
      <div className={s.zarf} data-p="zarf-on" aria-hidden="true"><div className={s.zarfOn} /><div className={s.zarfKapak} data-p="kapak" /></div>
      <div aria-live="polite">
        {giden && (
          <div className={s.yolda}>
            <h2>Bağlantı yolda.</h2>
            <p><b>{giden}</b> kayıtlıysa bağlantı birazdan orada. 30 dakika içinde aç ve şifreni belirle.</p>
            <p>Gelmezse gereksiz kutusuna bak. Hesabın yoksa staj komisyonuna yaz.</p>
            <button type="button" onClick={() => location.reload()}>Girişe dön</button>
          </div>
        )}
      </div>
    </Sahne>
  );
}
