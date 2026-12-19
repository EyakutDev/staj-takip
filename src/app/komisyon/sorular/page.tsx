import { Bot, Users } from "lucide-react";
import { Buton, Kart, Rozet, SayfaBasligi, tarihYaz } from "@/components/ui";
import type { Ton } from "@/lib/domain/durum";
import type { BekleyenSoru } from "@/lib/domain/types";
import { bekleyenSorular } from "@/lib/mock-data";

const DURUM: Record<BekleyenSoru["durum"], { etiket: string; ton: Ton }> = {
  CEVAPSIZ: { etiket: "Cevapsız", ton: "kirmizi" },
  OTOMATIK_YANIT: { etiket: "Otomatik yanıt", ton: "mavi" },
  YETKILI_INCELEDI: { etiket: "Yetkili inceledi", ton: "yesil" },
  YETKILI_DUZELTTI: { etiket: "Yetkili düzeltti", ton: "yesil" },
};

export default function SorularSayfasi() {
  return (
    <>
      <SayfaBasligi
        baslik="Öğrenci soruları"
        aciklama="Asistanın yanıtlayamadığı ve kontrol bekleyen sorular. Bir yanıt, benzer soruların hepsine gider."
      />
      <div className="space-y-4">
        {bekleyenSorular.map((s) => (
          <Kart key={s.id} className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Rozet ton={DURUM[s.durum].ton}>{DURUM[s.durum].etiket}</Rozet>
              {s.benzerSoruSayisi > 1 && (
                <span className="inline-flex items-center gap-1 text-xs text-soluk">
                  <Users className="size-3.5" /> {s.benzerSoruSayisi} benzer soru
                </span>
              )}
              <span className="ml-auto text-xs text-soluk">
                {s.ogrenci} · {tarihYaz(s.tarih, true)}
              </span>
            </div>
            <p className="mt-3 font-medium">{s.soru}</p>
            {s.otomatikYanit && (
              <div className="mt-3 flex gap-2 rounded-xl bg-zemin p-3 text-sm">
                <Bot className="mt-0.5 size-4 shrink-0 text-vurgu-600" />
                <p className="text-soluk">{s.otomatikYanit}</p>
              </div>
            )}
            <div className="mt-4 flex gap-2">
              {s.durum === "CEVAPSIZ" ? (
                <Buton boyut="kucuk">Yanıtla</Buton>
              ) : (
                <>
                  <Buton boyut="kucuk">Doğru olarak işaretle</Buton>
                  <Buton boyut="kucuk" varyant="ikincil">Düzelt</Buton>
                </>
              )}
            </div>
          </Kart>
        ))}
      </div>
    </>
  );
}
