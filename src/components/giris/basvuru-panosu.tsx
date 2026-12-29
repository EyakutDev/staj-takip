import type { ReactNode } from "react";
import type { BasvuruPanosu as Pano } from "@/lib/domain/basvuru-donemi";
import s from "./giris.module.css";

const cizgiler = <path d="M8 29h44M8 38h44M8 47h28" stroke="#c4c7cc" strokeWidth="2.5" />;

const BELGELER: { kod: string; ad: string; aciklama: string; cizim: ReactNode }[] = [
  {
    kod: "EK-1", ad: "Kabul formu", aciklama: "Firma imzalar",
    cizim: <>{cizgiler}<path d="M9 66c3-8 6-8 5-2s4 2 7-3 4 2 8 0" fill="none" stroke="#1f3a93" strokeWidth="2" strokeLinecap="round" /><circle cx="45" cy="60" r="9" fill="none" stroke="#2c4be0" strokeWidth="2" /><path d="m41 60 3 3 5-6" fill="none" stroke="#2c4be0" strokeWidth="2" /></>,
  },
  {
    kod: "EK-3", ad: "Staj listesi", aciklama: "Excel dosyası",
    cizim: <><path d="M8 27h44v8H8z" fill="#1f8a4c" /><path d="M8 27h44v38H8zM8 35h44M8 45h44M8 55h44M22 27v38M37 27v38" fill="none" stroke="#9bbfa8" strokeWidth="1.5" /></>,
  },
  {
    kod: "Ek 2", ad: "Ücret formu", aciklama: "Ücretliyse",
    cizim: <>{cizgiler}<circle cx="42" cy="58" r="10" fill="#f0b454" /><path d="M40 52v12c4 0 7-2 7-6M37 57l7-3M37 61l7-3" fill="none" stroke="#6b4300" strokeWidth="1.8" strokeLinecap="round" /></>,
  },
];

/** Girişin solundaki pano: başvuru tarihleri ve istenen belgeler. Herkese açık bilgidir, veritabanına bakmaz. */
export function BasvuruPanosu({ pano }: { pano: Pano }) {
  return (
    <>
      <h1 className={s.panoBaslik}>{pano.baslik}</h1>
      <div className={s.pano}>
        <div className={s.takvim} aria-hidden="true"><span>{pano.yaprak.ay}</span><b>{pano.yaprak.gun}</b><small>{pano.yaprak.haftaGunu}</small></div>
        <ul className={s.tarihler}>
          {pano.satirlar.map((x) => <li key={x.baslik}><b>{x.baslik}</b><span>{x.aciklama}</span></li>)}
        </ul>
      </div>
      <ul className={s.belgeler} aria-label="Başvuruda istenen belgeler">
        {BELGELER.map((b) => (
          <li key={b.kod}>
            <svg viewBox="0 0 60 76" aria-hidden="true"><rect x="1" y="1" width="58" height="74" rx="4" fill="#fff" />{b.cizim}<text x="8" y="19" fontSize="12" fontWeight="700" fill="#17181a">{b.kod}</text></svg>
            <div><b><span className="sr-only">{b.kod} </span>{b.ad}</b>{b.aciklama}</div>
          </li>
        ))}
      </ul>
    </>
  );
}
