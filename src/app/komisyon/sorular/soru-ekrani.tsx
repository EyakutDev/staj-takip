"use client";

import clsx from "clsx";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Bot, Check, Sparkles } from "lucide-react";
import { Avatar, Buton, Chip, Kbd, Panel, SayfaBasligi, Segment, tarihYaz } from "@/components/ui";
import { Anahtar, Toast, type ToastIcerik } from "@/components/ui/etkilesim";
import {
  AKTARMA_NEDENI,
  YANIT_DURUMU,
  ilkSoran,
  haftaOzeti,
  iyelikEki,
  sekmedekiler,
  soruSekmesi,
  sonSoruTarihi,
  type SoruSekmesi,
} from "@/lib/domain/sorular";
import type { SoruGrubu, SoruYaniti } from "@/lib/domain/types";

const kisaTarih = (iso: string) => tarihYaz(iso).replace(/ \d{4}$/, "");

/** Ctrl/⌘+Enter kısayolu; yazı alanının içindeyken de çalışır (asıl kullanım yeri orası). */
function useGonderKisayolu(gonder: () => void, etkin: boolean) {
  useEffect(() => {
    if (!etkin) return;
    const dinle = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        gonder();
      }
    };
    window.addEventListener("keydown", dinle);
    return () => window.removeEventListener("keydown", dinle);
  }, [gonder, etkin]);
}

/** Sorular ekranı (UYGULAMA_PLANI 3.7): solda gruplar, sağda seçili grubun yanıtı. */
export function SoruEkrani({ ilkGruplar, ilkGrup, yetkili, bugun }: {
  ilkGruplar: SoruGrubu[]; ilkGrup?: SoruGrubu; yetkili: string; bugun: string;
}) {
  const gruplar = ilkGruplar;
  const router = useRouter();
  const [sekme, setSekme] = useState<SoruSekmesi>(ilkGrup ? soruSekmesi(ilkGrup) : "aktarilan");
  const [seciliId, setSeciliId] = useState(ilkGrup?.id);
  const [toast, setToast] = useState<ToastIcerik | null>(null);
  const toastKapat = useCallback(() => setToast(null), []);

  const aktarilan = sekmedekiler(gruplar, "aktarilan");
  const kontrol = sekmedekiler(gruplar, "kontrol");
  const arsiv = sekmedekiler(gruplar, "arsiv");
  // "Aktarılan" sekmesinin altında kontrol bekleyen otomatik yanıtlar da durur (tasarımdaki gibi).
  const gorunen = sekme === "aktarilan" ? [...aktarilan, ...kontrol] : sekme === "kontrol" ? kontrol : arsiv;
  const secili = gorunen.find((g) => g.id === seciliId) ?? gorunen[0];
  const sonGun = [bugun, ...gruplar.map((g) => sonSoruTarihi(g).slice(0, 10))].sort().at(-1)!;
  const hafta = haftaOzeti(gruplar, sonGun);

  /** Kararı sunucuya yazar; liste sunucudan yenilenir. Hata olursa toast gösterir. */
  async function kaydet(id: string, govde: object): Promise<SoruGrubu | null> {
    try {
      const yanit = await fetch(`/api/sorular/${encodeURIComponent(id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(govde),
      });
      const veri: unknown = await yanit.json().catch(() => null);
      if (!yanit.ok || !veri || typeof veri !== "object" || !("grup" in veri)) {
        const mesaj = veri && typeof veri === "object" && "hata" in veri && typeof veri.hata === "string" ? veri.hata : "Tekrar dene.";
        setToast({ baslik: "Yanıt kaydedilemedi", alt: mesaj });
        if (yanit.status === 409) router.refresh();
        return null;
      }
      router.refresh();
      return veri.grup as SoruGrubu;
    } catch {
      setToast({ baslik: "Yanıt kaydedilemedi", alt: "Bağlantı kurulamadı. Tekrar dene." });
      return null;
    }
  }

  return (
    <>
      <SayfaBasligi baslik="Sorular" aciklama={`son 7 günde ${hafta.soru} soru · ${iyelikEki(hafta.asistan)} asistan yanıtladı`} />
      <div className="grid gap-4 xl:h-[calc(100dvh-104px)] xl:min-h-[640px] xl:grid-cols-[360px_minmax(0,1fr)]">
      <Panel className="flex min-h-0 flex-col gap-3 p-3">
        <Segment
          koyu={false}
          secenekler={[
            { deger: "aktarilan", etiket: `Aktarılan ${aktarilan.length}` },
            { deger: "kontrol", etiket: `Kontrol ${kontrol.length}` },
            { deger: "arsiv", etiket: "Arşiv" },
          ]}
          deger={sekme}
          degistir={(s) => {
            setSekme(s);
            setSeciliId(undefined);
          }}
        />
        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
          {sekme === "aktarilan" && (
            <>
              {aktarilan.map((g) => (
                <GrupSatiri key={g.id} g={g} secili={g.id === secili?.id} sec={() => setSeciliId(g.id)} />
              ))}
              {aktarilan.length === 0 && <Bos>Komisyona aktarılan soru kalmadı.</Bos>}
              {kontrol.length > 0 && (
                <div className="flex items-center gap-2 px-3 pb-1 pt-4 text-[13px] font-semibold">
                  Kontrol bekleyen otomatik yanıtlar
                  <span className="rounded-full bg-surface px-1.5 text-xs text-ink-3">{kontrol.length}</span>
                </div>
              )}
              {kontrol.map((g) => (
                <GrupSatiri key={g.id} g={g} secili={g.id === secili?.id} sec={() => setSeciliId(g.id)} />
              ))}
            </>
          )}
          {sekme !== "aktarilan" &&
            gorunen.map((g) => <GrupSatiri key={g.id} g={g} secili={g.id === secili?.id} sec={() => setSeciliId(g.id)} />)}
          {sekme === "kontrol" && kontrol.length === 0 && <Bos>Kontrol bekleyen otomatik yanıt yok.</Bos>}
          {sekme === "arsiv" && arsiv.length === 0 && <Bos>Arşivde yanıt yok.</Bos>}
        </div>
      </Panel>

      <Panel className="flex min-h-[560px] flex-col">
        {!secili ? (
          <div className="grid flex-1 place-items-center p-10 text-ink-5">Bu sekmede soru yok.</div>
        ) : soruSekmesi(secili) === "aktarilan" ? (
          <AktarilanDetay
            key={secili.id}
            g={secili}
            yetkili={yetkili}
            bugun={bugun}
            yanitla={async (metin, secim) => {
              const yeni = await kaydet(secili.id, { islem: "yanitla", metin, ...secim });
              if (!yeni) return;
              setToast({
                baslik: `${yeni.yanit!.alici} öğrenciye yanıt gönderildi`,
                alt: secim.arsive ? "Onaylı yanıt olarak arşive eklendi." : "Arşive eklenmedi; asistan bu yanıtı kullanmayacak.",
              });
            }}
          />
        ) : soruSekmesi(secili) === "kontrol" ? (
          <KontrolDetay
            key={secili.id}
            g={secili}
            incele={async (metin) => {
              const yeni = await kaydet(secili.id, { islem: "incele", metin });
              if (!yeni) return;
              setToast({ baslik: "Yanıt arşive eklendi", alt: `${YANIT_DURUMU[yeni.yanit!.durum]} · ${yeni.ogrenciSayisi} öğrenci` });
            }}
          />
        ) : (
          <ArsivDetay key={secili.id} g={secili} />
        )}
      </Panel>
      <Toast icerik={toast} kapat={toastKapat} />
      </div>
    </>
  );
}

function Bos({ children }: { children: ReactNode }) {
  return <p className="px-3 py-8 text-center text-[13px] text-ink-5">{children}</p>;
}

function GrupSatiri({ g, secili, sec }: { g: SoruGrubu; secili: boolean; sec: () => void }) {
  const sekme = soruSekmesi(g);
  return (
    <button
      type="button"
      onClick={sec}
      aria-current={secili ? "true" : undefined}
      className={clsx(
        "flex flex-col gap-1.5 rounded-[20px] px-3 py-2.5 text-left transition",
        secili ? "bg-surface shadow-[0_0_0_1px_var(--edge)]" : "hover:bg-surface/60",
      )}
    >
      <span className="font-semibold leading-snug">{g.baslik}</span>
      <span className="flex items-center gap-2 text-[13px] text-ink-5">
        <span className="rounded-full bg-surface px-2 py-px text-ink-3">{g.ogrenciSayisi} öğrenci</span>
        {sekme === "aktarilan" && g.aktarma && (
          <span className={clsx(AKTARMA_NEDENI[g.aktarma.neden].uyari && "text-amber")}>
            {AKTARMA_NEDENI[g.aktarma.neden].etiket}
          </span>
        )}
        {sekme === "kontrol" &&
          (g.yanit?.hesap ? (
            <span className="rounded-md bg-surface px-1.5 py-px font-mono text-[10.5px] font-semibold text-ink-3">HESAP</span>
          ) : (
            <span className="truncate">{g.yanit?.kaynaklar[0]}</span>
          ))}
        {sekme === "arsiv" && g.yanit && <span className="truncate">{YANIT_DURUMU[g.yanit.durum]}</span>}
        <span className="ml-auto shrink-0">
          {sekme === "kontrol" ? (
            <Chip className="!py-0.5 !text-xs">Otomatik yanıt</Chip>
          ) : (
            kisaTarih(sekme === "arsiv" ? g.yanit!.tarih : g.sorular.reduce((s, q) => (q.tarih > s ? q.tarih : s), ""))
          )}
        </span>
      </span>
    </button>
  );
}

function Baslik({ g, chip, alt }: { g: SoruGrubu; chip: ReactNode; alt: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="min-w-0 flex-1">
        <h2 className="text-[21px] font-[650] tracking-[-0.02em]">{g.baslik}</h2>
        <p className="mt-1 text-[13px] text-ink-5">{alt}</p>
      </div>
      {chip}
    </div>
  );
}

function OgrenciSorulari({ g }: { g: SoruGrubu }) {
  const fazla = g.ogrenciSayisi - g.sorular.length;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[...g.sorular]
        .sort((a, b) => (a.tarih > b.tarih ? 1 : -1))
        .map((s) => (
          <div key={s.id} className="flex items-start gap-2.5">
            <Avatar ad={s.ogrenci} boyut={28} className="mt-1" />
            <div className="min-w-0 rounded-[18px] bg-surface px-3.5 py-2">
              <p className="text-xs text-ink-5">
                {s.ogrenci} · {kisaTarih(s.tarih)}
              </p>
              <p className="text-[14.5px]">{s.metin}</p>
            </div>
          </div>
        ))}
      {fazla > 0 && <p className="self-center text-[13px] text-ink-5">+{fazla} öğrenci benzer soruyu sordu</p>}
    </div>
  );
}

/** Öğrencinin göreceği yanıt kartı: logo, metin, durum ve kaynak rozetleri. */
function YanitOnizleme({ yanit, baslik }: { yanit: Pick<SoruYaniti, "metin" | "durum" | "kaynaklar" | "yetkili" | "tarih" | "hesap">; baslik: string }) {
  const onayli = yanit.durum !== "OTOMATIK";
  return (
    <div className="rounded-[22px] bg-surface p-4">
      <p className="text-xs font-medium text-ink-5">{baslik}</p>
      <div className="mt-3 flex items-start gap-3">
        <i className="k-logo mt-0.5 size-8 shrink-0 rounded-[10px]" />
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-line text-[14.5px] leading-relaxed">{yanit.metin}</p>
          {yanit.hesap && (
            <p className="mt-2 font-mono text-[11px] font-semibold tracking-wide text-ink-3">
              HESAP · tarih fonksiyonu hesapladı, model değil
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {onayli ? (
              <Chip ton="ok">
                <Check className="size-3" strokeWidth={2.6} /> {YANIT_DURUMU[yanit.durum]} · {tarihYaz(yanit.tarih)}
              </Chip>
            ) : (
              <Chip ton="sig">
                <Bot className="size-3" /> {YANIT_DURUMU.OTOMATIK}
              </Chip>
            )}
            {yanit.yetkili && <Chip className="bg-card shadow-edge">{yanit.yetkili}</Chip>}
            {yanit.kaynaklar.map((k) => (
              <Chip key={k} className="bg-card shadow-edge">
                {k}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Altlik({ g, children }: { g: SoruGrubu; children: ReactNode }) {
  return (
    <div className="mt-auto flex flex-wrap items-center gap-2.5 border-t border-edge px-[26px] py-4">
      <span className="mr-auto text-[13px] text-ink-5">Kapsam: {g.kapsam}</span>
      {children}
    </div>
  );
}

function AktarilanDetay({
  g,
  yetkili,
  bugun,
  yanitla,
}: {
  g: SoruGrubu;
  yetkili: string;
  bugun: string;
  yanitla: (metin: string, secim: { hepsine: boolean; arsive: boolean }) => void;
}) {
  const [metin, setMetin] = useState("");
  const [hepsine, setHepsine] = useState(true);
  const [arsive, setArsive] = useState(true);
  const a = g.aktarma!;
  const bos = metin.trim() === "";
  const gonder = useCallback(() => {
    if (!bos) yanitla(metin, { hepsine, arsive });
  }, [bos, metin, hepsine, arsive, yanitla]);
  useGonderKisayolu(gonder, true);

  return (
    <>
      <div className="flex flex-col gap-5 overflow-y-auto px-[26px] pb-5 pt-6">
        <Baslik
          g={g}
          chip={<Chip ton="sig">Yanıt bekliyor</Chip>}
          alt={`${g.ogrenciSayisi} öğrenci benzer soruyu sordu · asistan komisyona aktardı, ${kisaTarih(a.tarih)}`}
        />
        <OgrenciSorulari g={g} />

        <div className={clsx("rounded-[18px] px-4 py-3 text-[14px] leading-relaxed", AKTARMA_NEDENI[a.neden].uyari ? "bg-amber-bg" : "bg-surface")}>
          <span className="mr-1.5 rounded-md bg-card px-1.5 py-px font-mono text-[10.5px] font-semibold tracking-wide text-ink-3 shadow-edge">
            NEDEN
          </span>
          {a.aciklama}
          {a.bakilan.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {a.bakilan.map((k, i) => <li key={`${k.ad}-${i}`}><b className="font-semibold">{k.ad}</b> · {k.konu}</li>)}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <div className="flex items-center">
            <label htmlFor="komisyon-yaniti" className="text-[15px] font-semibold">
              Komisyon yanıtı
            </label>
            <button
              type="button"
              onClick={() => setMetin(a.taslak)}
              disabled={!a.taslak}
              className="ml-auto inline-flex items-center gap-1.5 text-[13px] font-semibold text-signal enabled:hover:underline disabled:text-ink-5"
            >
              <Sparkles className="size-3.5" /> Kaynak taslağını kullan
            </button>
          </div>
          <textarea
            id="komisyon-yaniti"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            rows={3}
            placeholder="Öğrencilere gidecek yanıtı yaz…"
            className="w-full resize-y rounded-[18px] bg-card px-4 py-3 text-[14.5px] leading-relaxed shadow-edge-in outline-none placeholder:text-ink-5 focus:shadow-[inset_0_0_0_2px_var(--ink)]"
          />
          <div className="flex flex-col gap-3 pt-1">
            {g.ogrenciSayisi > 1 && (
              <Anahtar
                acik={hepsine}
                degistir={setHepsine}
                etiket={`${g.ogrenciSayisi} öğrencinin hepsine gönder`}
                aciklama={hepsine ? undefined : `Kapalıyken yalnızca ilk soran öğrenci (${ilkSoran(g)}) yanıtı alır.`}
              />
            )}
            <Anahtar
              acik={arsive}
              degistir={setArsive}
              etiket="Onaylı yanıt olarak arşive ekle"
              aciklama={
                arsive
                  ? "Asistan bundan sonra bu soruyu bu yanıtla, “Komisyon onaylı” etiketiyle cevaplar."
                  : "Yanıt yalnızca bu öğrencilere gider; asistan benzer sorularda yine komisyona aktarır."
              }
            />
          </div>
        </div>

        {!bos && (
          <YanitOnizleme
            baslik="Öğrenci böyle görecek"
            yanit={{ metin, durum: "KOMISYON_ONAYLI", kaynaklar: [], yetkili, tarih: `${bugun}T12:00:00` }}
          />
        )}
      </div>
      <Altlik g={g}>
        <Buton disabled title="Kaynak düzenleme yakında">
          Kaynağa madde ekle
        </Buton>
        <Buton varyant="ink" disabled={bos} onClick={gonder}>
          {arsive ? "Yanıtla ve arşive ekle" : "Yanıtla"} <Kbd koyu>⌘↵</Kbd>
        </Buton>
      </Altlik>
    </>
  );
}

function KontrolDetay({ g, incele }: { g: SoruGrubu; incele: (metin: string) => void }) {
  const yanit = g.yanit!;
  const [duzenle, setDuzenle] = useState(false);
  const [metin, setMetin] = useState(yanit.metin);
  const bos = metin.trim() === "";
  const gonder = useCallback(() => {
    if (!bos) incele(metin);
  }, [bos, metin, incele]);
  useGonderKisayolu(gonder, true);
  const degisti = metin.trim() !== yanit.metin.trim();

  return (
    <>
      <div className="flex flex-col gap-5 overflow-y-auto px-[26px] pb-5 pt-6">
        <Baslik
          g={g}
          chip={<Chip>Otomatik yanıt</Chip>}
          alt={`${g.ogrenciSayisi} öğrenci benzer soruyu sordu · asistan yanıtladı, yetkili kontrolü bekliyor`}
        />
        <OgrenciSorulari g={g} />
        {duzenle ? (
          <div className="flex flex-col gap-2.5">
            <label htmlFor="duzeltilen-yanit" className="text-[15px] font-semibold">
              Yanıtı düzelt
            </label>
            <textarea
              id="duzeltilen-yanit"
              value={metin}
              onChange={(e) => setMetin(e.target.value)}
              rows={4}
              className="w-full resize-y rounded-[18px] bg-card px-4 py-3 text-[14.5px] leading-relaxed shadow-edge-in outline-none focus:shadow-[inset_0_0_0_2px_var(--ink)]"
            />
            <p className="text-xs text-ink-5">
              Kaydedince yanıt “Yetkili düzeltti” etiketiyle arşive girer; asistan benzer sorularda bunu verir.
            </p>
          </div>
        ) : (
          <YanitOnizleme baslik="Asistanın verdiği yanıt" yanit={yanit} />
        )}
      </div>
      <Altlik g={g}>
        {duzenle ? (
          <Buton
            onClick={() => {
              setMetin(yanit.metin);
              setDuzenle(false);
            }}
          >
            Vazgeç
          </Buton>
        ) : (
          <Buton onClick={() => setDuzenle(true)}>Düzelt</Buton>
        )}
        <Buton varyant="ink" disabled={bos} onClick={gonder}>
          {degisti ? "Düzeltip arşive ekle" : "Doğru, arşive ekle"} <Kbd koyu>⌘↵</Kbd>
        </Buton>
      </Altlik>
    </>
  );
}

function ArsivDetay({ g }: { g: SoruGrubu }) {
  const yanit = g.yanit!;
  return (
    <>
      <div className="flex flex-col gap-5 overflow-y-auto px-[26px] pb-5 pt-6">
        <Baslik
          g={g}
          chip={<Chip ton="ok">{YANIT_DURUMU[yanit.durum]}</Chip>}
          alt={`${yanit.alici} öğrenciye gitti · ${yanit.yetkili ?? "asistan"} · ${tarihYaz(yanit.tarih)}`}
        />
        <OgrenciSorulari g={g} />
        <YanitOnizleme baslik="Öğrencinin gördüğü yanıt" yanit={yanit} />
        {!yanit.arsivde && (
          <p className="rounded-[18px] bg-amber-bg px-4 py-3 text-[13.5px] text-amber">
            Bu yanıt onaylı yanıt arşivinde değil; asistan benzer sorularda yine komisyona aktarır.
          </p>
        )}
      </div>
      <Altlik g={g}>
        <span className="text-[13px] text-ink-5">
          {yanit.arsivde ? "Asistan benzer sorulara bu yanıtı veriyor." : "Yalnızca soran öğrencilere gitti."}
        </span>
      </Altlik>
    </>
  );
}
