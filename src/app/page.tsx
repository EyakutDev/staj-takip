import Link from "next/link";
import { TemaSecici } from "@/components/layout/tema-secici";
import { ArrowRight, ClipboardList, GraduationCap, ShieldCheck, Waves } from "lucide-react";

const ROLLER = [
  {
    href: "/ogrenci",
    baslik: "Öğrenci",
    aciklama: "Başvuru yap, belgelerini yükle, durumunu takip et, staj asistanına soru sor.",
    ikon: GraduationCap,
  },
  {
    href: "/komisyon",
    baslik: "Staj komisyonu",
    aciklama: "Başvuruları incele, düzeltme iste, sigorta listesini büroya tek tıkla gönder.",
    ikon: ShieldCheck,
  },
  {
    href: "/danisman",
    baslik: "Danışman",
    aciklama: "Komisyonun tamamladığı stajları gör, OBS'ye not girişini takip et.",
    ikon: ClipboardList,
  },
];

export default function Giris() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-6">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-vurgu-100/70 to-transparent" />
      <div className="absolute right-6 top-6">
        <TemaSecici />
      </div>
      <div className="relative w-full max-w-4xl">
        <div className="mb-10 text-center">
          <span className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-vurgu-600 text-white shadow-lg shadow-vurgu-600/20">
            <Waves className="size-6" />
          </span>
          <h1 className="text-3xl font-semibold tracking-tight">Staj Takip Sistemi</h1>
          <p className="mt-2 text-soluk">
            Bilgisayar Mühendisliği · Başvurudan not girişine kadar tüm staj süreci tek yerde
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {ROLLER.map(({ href, baslik, aciklama, ikon: Ikon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-2xl border border-cizgi bg-yuzey p-6 shadow-[var(--golge)] transition hover:-translate-y-0.5 hover:border-vurgu-500 hover:shadow-lg hover:shadow-vurgu-600/5"
            >
              <Ikon className="size-6 text-vurgu-600" />
              <h2 className="mt-4 font-semibold">{baslik}</h2>
              <p className="mt-1 text-sm text-soluk">{aciklama}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-vurgu-700">
                Demo olarak gir <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-soluk">
          Bu bir prototiptir. Tüm öğrenci ve firma bilgileri sentetiktir. Gerçek girişte üniversite hesabı kullanılacak.
        </p>
      </div>
    </div>
  );
}
