import { Suspense } from "react";
import { LogOut } from "lucide-react";
import { Avatar, Buton, Panel, PanelBaslik, SayfaBasligi } from "@/components/ui";
import type { Rol } from "@/lib/domain/types";
import { rolGerekli } from "@/lib/oturum/sunucu";
import { demoKullanicilar, tamAd } from "@/lib/veri/demo-kullanicilar";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";
import { SifreFormu, TelefonFormu } from "./hesap-formlari";

/** Kişinin kendi kaydı. Şifre özeti dışarı verilmez, yalnızca var olup olmadığı. */
async function hesabiOku(id: string) {
  if (!process.env.DATABASE_URL) {
    const k = demoKullanicilar.find((d) => d.id === id)!;
    const d = demoKullanicilar.find((x) => x.id === k.danismanId);
    return { eposta: k.eposta, numara: k.numara, telefon: k.telefon, danisman: d && tamAd(d), sifreVar: false };
  }
  const k = await prismaIstemcisi().kullanici.findUniqueOrThrow({ where: { id }, include: { danisman: true } });
  return { eposta: k.eposta, numara: k.numara, telefon: k.telefon, danisman: k.danisman && tamAd(k.danisman), sifreVar: Boolean(k.sifreOzeti) };
}

async function Icerik({ rol }: { rol: Rol }) {
  const kullanici = await rolGerekli(rol);
  const h = await hesabiOku(kullanici.id);
  const satirlar = [
    ["E-posta", h.eposta],
    ...(h.numara ? [["Öğrenci numarası", h.numara]] : []),
    ...(rol === "OGRENCI" ? [["Danışman", h.danisman ?? "Henüz atanmadı"]] : []),
  ];
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel>
        <div className="flex items-center gap-3.5 px-[22px] pb-3 pt-5">
          <Avatar ad={kullanici.ad} boyut={52} />
          <div className="min-w-0">
            <h2 className="text-lg font-[650] tracking-tight wrap-anywhere">{kullanici.ad}</h2>
            <p className="text-[13px] text-ink-5">{rol === "OGRENCI" ? "Öğrenci" : kullanici.alt}</p>
          </div>
        </div>
        <dl className="px-[22px] pb-2">
          {satirlar.map(([ad, deger]) => (
            <div key={ad} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 border-t border-edge py-3">
              <dt className="text-ink-5">{ad}</dt>
              <dd className="font-medium wrap-anywhere">{deger}</dd>
            </div>
          ))}
        </dl>
        {rol === "OGRENCI" && <TelefonFormu ilk={h.telefon ?? ""} />}
        <p className="border-t border-edge px-[22px] py-3.5 text-[13px] text-ink-5">
          {rol === "KOMISYON" ? "Ad, e-posta ve görev bilgileri Kullanıcılar sayfasından düzeltilir." : "Yanlış bir bilgi varsa staj komisyonuna yaz, oradan düzeltilir."}
        </p>
      </Panel>
      <div className="grid gap-4">
        <Panel>
          <PanelBaslik baslik="Şifreni değiştir" />
          {h.sifreVar ? <SifreFormu eposta={h.eposta} numara={h.numara ?? undefined} /> : (
            <p className="px-[22px] pb-5 text-ink-3">
              {kullanici.demo ? "Deneme hesabıyla girdin; bu hesabın şifresi yok." : "Bu hesabın henüz şifresi yok."} Şifre, giriş ekranındaki
              “İlk kez giriyorum” ile gelen bağlantıdan belirlenir.
            </p>
          )}
        </Panel>
        <Panel className="flex flex-wrap items-center gap-3 px-[22px] py-4">
          <p className="min-w-0 flex-1 text-ink-3">Ortak bir bilgisayardaysan işin bitince çık.</p>
          <form action="/cikis" method="post"><Buton type="submit"><LogOut className="size-4" aria-hidden="true" /> Çıkış yap</Buton></form>
        </Panel>
      </div>
    </div>
  );
}

/** Hesabım: üç rolün ortak sayfası. */
export function HesapSayfasi({ rol }: { rol: Rol }) {
  return (
    <>
      <SayfaBasligi baslik="Hesabım" aciklama="Bilgilerin ve şifren" />
      <Suspense fallback={<div className="h-64 animate-pulse rounded-pane bg-card" />}><Icerik rol={rol} /></Suspense>
    </>
  );
}
