"use client";

import clsx from "clsx";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Logo } from "@/components/marka";
import s from "./giris.module.css";
import { bekle, esintiBaslat, sahneHareketi } from "./hareket";
import { newsreader } from "./yazi";

const bos = () => () => undefined;
const bugunYaz = () => new Date().toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Istanbul" });
/** Bugünün tarihi yalnızca tarayıcıda yazılır; sunucuda çizilen sayfada boş durur. */
const useBugun = () => useSyncExternalStore(bos, bugunYaz, () => "");

/** Ekranın hareket denetimi. `mesgul`: imza, kaşe ya da zarf oynarken ikinci işlem başlamasın. */
export function useSahne() {
  const kok = useRef<HTMLElement>(null);
  const mesgulRef = useRef(false);
  const [mesgul, setMesgul] = useState(false);
  const [selam, setSelam] = useState<string>();
  const kilitle = useCallback((k: boolean) => { mesgulRef.current = k; setMesgul(k); }, []);

  useEffect(() => esintiBaslat(kok.current!, () => mesgulRef.current), []);
  // Geri tuşuyla dönülünce tarayıcı, kâğıdı uçmuş haldeki eski sayfayı gösterebilir.
  useEffect(() => {
    const don = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    addEventListener("pageshow", don);
    return () => removeEventListener("pageshow", don);
  }, []);

  const hareket = useCallback(() => sahneHareketi(kok.current!), []);
  /** Kaşe, uçan kâğıt, "Merhaba Elif" ve kişinin sayfası. */
  const iceriAl = useCallback(async (hedef: string, ad: string) => {
    await hareket().onaylaVeUcur();
    setSelam(ad);
    await bekle(1000);
    // Tam sayfa yükleme: önceki oturumdan kalan hiçbir ekran bellekte kalmasın.
    location.assign(hedef);
  }, [hareket]);

  return { kok, mesgul, mesgulRef, kilitle, hareket, selam, iceriAl };
}

function Baslik({ satirlar, tur, hizli }: { satirlar: string[]; tur?: "uzun" | "iki"; hizli: boolean }) {
  const sureler = satirlar.map((x) => Math.min(x.length, 14) * (hizli ? 48 : 85));
  return (
    <h1 key={satirlar.join()} className={clsx(s.baslik, tur && s[tur])} aria-label={satirlar.join(" ")}>
      {satirlar.map((x, i) => {
        const once = sureler.slice(0, i).reduce((a, b) => a + b + 90, hizli ? 40 : 350);
        return <span key={x} aria-hidden="true" style={{ "--u": `${sureler[i]}ms`, "--g": `${once}ms` } as React.CSSProperties}>{x}</span>;
      })}
    </h1>
  );
}

export function Sahne({ kok, baslik = [], altsoz, sol, selam, children }: {
  kok: React.RefObject<HTMLElement | null>;
  baslik?: string[];
  altsoz?: string;
  /** Başlığın yerine gösterilen içerik; içeri girerken yerini karşılamaya bırakır. */
  sol?: ReactNode;
  selam?: string;
  children: ReactNode;
}) {
  const satirlar = selam ? ["Merhaba", selam] : baslik;
  return (
    <main ref={kok} className={clsx(s.sahne, newsreader.variable)}>
      <div className={s.marka}><Logo />Staj Takip</div>
      <section className={s.soz} data-p="soz">
        {sol && !selam ? sol : <Baslik satirlar={satirlar} hizli={Boolean(selam)} tur={satirlar.some((x) => x.length > 8) ? "uzun" : satirlar[0] === "Merhaba" ? "iki" : undefined} />}
        <p className={s.altsoz} aria-live="polite">{selam ? "Sayfan açılıyor." : altsoz}</p>
      </section>
      <div className={s.masa}>
        <div className={clsx(s.yaprak, s.y1)} data-p="y1">
          <svg aria-hidden="true"><defs><pattern id="tablo" width="68" height="24" patternUnits="userSpaceOnUse"><path d="M68 0V24H0" fill="none" stroke="#b4b8be" /></pattern></defs><rect width="100%" height="100%" fill="url(#tablo)" /></svg>
        </div>
        <div className={clsx(s.yaprak, s.y2)} data-p="y2">
          <svg aria-hidden="true"><defs><pattern id="defter" width="20" height="26" patternUnits="userSpaceOnUse"><path d="M0 25.5H20" stroke="#bcc7d6" /></pattern></defs><rect width="100%" height="100%" fill="url(#defter)" /></svg>
        </div>
        {children}
      </div>
      {/* Kaşelerin mürekkebini hafifçe aşındırır. */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <filter id="asinma" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed="4" result="g" />
          <feDisplacementMap in="SourceGraphic" in2="g" scale="1" result="d" />
          <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -4 0 0 0 3.35" result="m" />
          <feComposite in="d" in2="m" operator="in" />
        </filter>
      </svg>
    </main>
  );
}

export function FormUstu({ ad, bolum }: { ad: string; bolum: string }) {
  const bugun = useBugun();
  return (
    <>
      <div className={s.ust}><b>{ad}</b><span>Tarih<time>{bugun}</time></span></div>
      <div className={s.bolum}>{bolum}</div>
    </>
  );
}

/** İmza ve kaşe kutuları. Yalnızca görsel: yanıt, ekrandaki yazıyla da verilir. */
export function ImzaVeKase() {
  const bugun = useBugun();
  return (
    <div className={s.kutular} aria-hidden="true">
      <div className={s.kutu}><small>İmza</small><svg className={s.imza} viewBox="0 0 180 84"><path data-p="imza" /></svg></div>
      <div className={s.kutu}>
        <small>Kaşe</small>
        <svg className={clsx(s.kase, s.onay)} data-p="onay" viewBox="0 0 124 124">
          <g filter="url(#asinma)" fill="currentColor">
            <circle cx="62" cy="62" r="58" fill="none" stroke="currentColor" strokeWidth="3" />
            <circle cx="62" cy="62" r="39" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path id="yay1" d="M16 62a46 46 0 0 1 92 0" fill="none" />
            <path id="yay2" d="M9.5 62a52.5 52.5 0 0 0 105 0" fill="none" />
            <text fontSize="13" fontWeight="700" letterSpacing="2.4" textAnchor="middle"><textPath href="#yay1" startOffset="50%">STAJ TAKİP</textPath></text>
            <text fontSize="10" fontWeight="700" letterSpacing=".8" textAnchor="middle"><textPath href="#yay2" startOffset="50%">BİLGİSAYAR MÜH.</textPath></text>
            <text x="62" y="62" fontSize="17" fontWeight="700" textAnchor="middle">GİRİŞ</text>
            <text x="62" y="77" fontSize="10.5" fontWeight="600" textAnchor="middle">{bugun}</text>
          </g>
        </svg>
      </div>
    </div>
  );
}

/** Göster/Gizle düğmeli şifre satırı. */
export function SifreSatiri({ etiket, ad, tamamla, aciklayan, girdi, degisti, defaultValue }: {
  etiket: string;
  ad: string;
  tamamla: "current-password" | "new-password";
  aciklayan: string;
  girdi: React.RefObject<HTMLInputElement | null>;
  degisti?: () => void;
  defaultValue?: string;
}) {
  const [acik, setAcik] = useState(false);
  return (
    <div className={clsx(s.satir, s.sifre)}>
      <label>
        <small>{etiket}</small>
        <input ref={girdi} name={ad} type={acik ? "text" : "password"} maxLength={200} autoComplete={tamamla} autoCapitalize="none" spellCheck={false}
          aria-describedby={aciklayan} onChange={degisti} defaultValue={defaultValue} />
      </label>
      <button type="button" className={s.goster} aria-pressed={acik} aria-label={`${etiket}: ${acik ? "gizle" : "göster"}`} onClick={() => setAcik(!acik)}>{acik ? "Gizle" : "Göster"}</button>
    </div>
  );
}

/** Sunucuya gönderir; yanıt okunamazsa anlaşılır bir hata döner. */
export async function istekGonder<T extends object>(adres: string, secenek: RequestInit): Promise<{ durum: number; govde: Partial<T> & { hata?: string } }> {
  const hatali = (hata: string) => ({ hata }) as Partial<T> & { hata: string };
  try {
    const y = await fetch(adres, { method: "POST", ...secenek });
    const govde = await y.json().catch(() => ({}));
    return { durum: y.status, govde: y.ok || govde.hata ? govde : hatali("Bir sorun oldu. Yeniden dene.") };
  } catch {
    return { durum: 0, govde: hatali("Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.") };
  }
}
