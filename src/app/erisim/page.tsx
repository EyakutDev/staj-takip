import type { Metadata } from "next";
import { Suspense } from "react";
import { Buton, EtiketliGirdi } from "@/components/ui";
import { Logo } from "@/components/marka";

export const metadata: Metadata = { title: "Erişim · Staj Takip", robots: { index: false, follow: false } };

const HATALAR: Record<string, string> = {
  yanlis: "Şifre yanlış. Tekrar dene.",
  cok: "Çok fazla yanlış deneme yapıldı. 10 dakika sonra tekrar dene.",
};

async function Hata({ arama }: { arama: PageProps<"/erisim">["searchParams"] }) {
  const { hata } = await arama;
  const metin = typeof hata === "string" ? HATALAR[hata] : undefined;
  return metin ? <p role="alert" className="rounded-2xl bg-amber-bg px-4 py-3 text-[13px] text-amber">{metin}</p> : null;
}

/** Yayındaki demo sürümün erişim şifresi ekranı (bkz. src/proxy.ts). */
export default function Erisim({ searchParams }: PageProps<"/erisim">) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-board px-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <Logo className="size-10" />
          <div>
            <h1 className="text-[22px] font-[650] tracking-[-0.025em]">Staj Takip</h1>
            <p className="text-ink-5">Demo sürüm</p>
          </div>
        </div>
        <form action="/erisim/gir" method="post" className="flex flex-col gap-4 rounded-[22px] bg-card p-5 shadow-edge">
          <Suspense>
            <Hata arama={searchParams} />
          </Suspense>
          <EtiketliGirdi etiket="Erişim şifresi" type="password" name="sifre" required maxLength={200} autoComplete="current-password" />
          <Buton type="submit" varyant="sig">Devam et</Buton>
        </form>
        <p className="mt-4 text-xs text-ink-5">Bütün öğrenci ve firma bilgileri sentetiktir. Gerçek kişisel belgelerini yükleme.</p>
      </div>
    </main>
  );
}
