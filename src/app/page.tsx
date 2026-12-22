import { Suspense } from "react";
import { ArrowRight, ClipboardList, GraduationCap, ShieldCheck, type LucideIcon } from "lucide-react";
import type { Rol } from "@/lib/domain/types";
import { demoKullanicilar, GIRIS_HESAPLARI, oturumKullanicisi } from "@/lib/veri/demo-kullanicilar";
import { girisYap } from "./giris-islemleri";
import { Logo } from "@/components/marka";

const ROL_BILGISI: Partial<Record<Rol, { baslik: string; aciklama: string; ikon: LucideIcon }>> = {
  OGRENCI: { baslik: "Öğrenci", aciklama: "Başvur, belgelerini yükle, durumunu takip et, asistana sor.", ikon: GraduationCap },
  KOMISYON: { baslik: "Staj komisyonu", aciklama: "Başvuruları incele, düzeltme iste, sigorta listesini büroya gönder.", ikon: ShieldCheck },
  DANISMAN: { baslik: "Danışman", aciklama: "Öğrencilerinin tamamlanan stajlarını gör, OBS'ye not girişini takip et.", ikon: ClipboardList },
};

const HESAPLAR = GIRIS_HESAPLARI.map((id) => oturumKullanicisi(demoKullanicilar.find((k) => k.id === id)!));

const UYARILAR: Record<string, string> = {
  gerekli: "Bu sayfayı görmek için giriş yap.",
  gecersiz: "Bu hesapla giriş yapılamadı.",
};

/** `?oturum=` uyarısı. Adres çalışma anı verisi olduğu için sayfanın geri kalanından ayrı çizilir. */
async function OturumUyarisi({ arama }: { arama: PageProps<"/">["searchParams"] }) {
  const { oturum } = await arama;
  const metin = typeof oturum === "string" ? UYARILAR[oturum] : undefined;
  return metin ? (
    <p role="alert" className="mb-4 rounded-2xl bg-amber-bg px-4 py-3 text-[13px] text-amber">{metin}</p>
  ) : null;
}

/**
 * Giriş: demo hesaplarından biriyle oturum açılır. VARSAYIM: gerçek giriş yöntemi kuruma
 * sorulacak (KARARLAR → Kuruma sorulacaklar); o gelince yalnızca `girisYap` değişir.
 */
export default function Giris({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-board px-6">
      <div className="w-full max-w-3xl">
        <div className="mb-8 flex items-center gap-3">
          <Logo className="size-10" />
          <div>
            <h1 className="text-[22px] font-[650] tracking-[-0.025em]">Staj Takip</h1>
            <p className="text-ink-5">Bilgisayar Mühendisliği · başvurudan not girişine kadar staj süreci</p>
          </div>
        </div>

        <Suspense>
          <OturumUyarisi arama={searchParams} />
        </Suspense>

        <form action={girisYap} className="flex flex-col gap-2">
          {HESAPLAR.map((hesap) => {
            const bilgi = ROL_BILGISI[hesap.rol]!;
            const Ikon = bilgi.ikon;
            return (
              <button
                key={hesap.id}
                type="submit"
                name="hesap"
                value={hesap.id}
                className="group flex items-center gap-4 rounded-[22px] bg-card p-4 pr-5 text-left shadow-edge transition hover:shadow-[0_0_0_1.5px_var(--signal)]"
              >
                <span className="grid size-11 place-items-center rounded-full bg-surface text-ink-3 group-hover:bg-signal group-hover:text-white">
                  <Ikon className="size-5" strokeWidth={1.8} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">
                    {bilgi.baslik} <span className="font-normal text-ink-5">· {hesap.ad}</span>
                  </span>
                  <span className="block text-[13px] text-ink-5">{bilgi.aciklama}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-signal">
                  Demo olarak gir <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </button>
            );
          })}
        </form>

        <p className="mt-6 text-xs text-ink-5">
          Prototip. Bütün öğrenci ve firma bilgileri sentetiktir. Giriş demo hesaplarla yapılır;
          gerçek giriş yöntemi kurumla netleşecek.
        </p>
      </div>
    </div>
  );
}
