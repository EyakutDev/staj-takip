import Link from "next/link";
import { ArrowRight, ClipboardList, GraduationCap, ShieldCheck } from "lucide-react";

const ROLLER = [
  {
    href: "/ogrenci",
    baslik: "Öğrenci",
    aciklama: "Başvur, belgelerini yükle, durumunu takip et, asistana sor.",
    ikon: GraduationCap,
  },
  {
    href: "/komisyon",
    baslik: "Staj komisyonu",
    aciklama: "Başvuruları incele, düzeltme iste, sigorta listesini büroya gönder.",
    ikon: ShieldCheck,
  },
  {
    href: "/danisman",
    baslik: "Danışman",
    aciklama: "Tamamlanan stajları gör, OBS'ye not girişini takip et.",
    ikon: ClipboardList,
  },
];

/** Giriş: rol seçerek demo girişi. Gerçek girişte üniversite hesabı kullanılacak. */
export default function Giris() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-board px-6">
      <div className="w-full max-w-3xl">
        <div className="mb-8 flex items-center gap-3">
          <i className="k-logo size-10 rounded-xl" />
          <div>
            <h1 className="text-[22px] font-[650] tracking-[-0.025em]">Staj Takip</h1>
            <p className="text-ink-5">Bilgisayar Mühendisliği · başvurudan not girişine kadar staj süreci</p>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          {ROLLER.map(({ href, baslik, aciklama, ikon: Ikon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-4 rounded-[22px] bg-card p-4 pr-5 shadow-edge transition hover:shadow-[0_0_0_1.5px_var(--signal)]"
            >
              <span className="grid size-11 place-items-center rounded-full bg-surface text-ink-3 group-hover:bg-signal group-hover:text-white">
                <Ikon className="size-5" strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{baslik}</span>
                <span className="block text-[13px] text-ink-5">{aciklama}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-signal">
                Demo olarak gir <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-6 text-xs text-ink-5">
          Prototip. Bütün öğrenci ve firma bilgileri sentetiktir.
        </p>
      </div>
    </div>
  );
}
