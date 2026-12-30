"use client";

import clsx from "clsx";
import { createContext, useContext, Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUp, BadgeCheck, CircleAlert, FileText, Forward } from "lucide-react";
import { AsistanaSor } from "@/components/arama/arama-baglami";
import { ASISTAN_HATASI, SORU_UZUNLUGU, type AsistanYaniti, type Kaynak, type TarihHesabi } from "@/lib/asistan/yanitlayici";
import { useRouter } from "next/navigation";
import { komisyonListesineGirer, type Mesaj, type SohbetSayfasi } from "@/lib/asistan/sohbet";
import type { OgrencininSorusu } from "@/lib/domain/sorular";
import { AsistanIsareti } from "@/components/marka";

const Sohbet = createContext<(ReturnType<typeof useSohbetDurumu> & { sorular: OgrencininSorusu[] }) | null>(null);

export function SohbetSaglayici({ ilk, sorular, kalici, hesap, children }: {
  ilk: SohbetSayfasi; sorular: OgrencininSorusu[]; kalici: boolean; hesap: string; children: ReactNode;
}) {
  const durum = { ...useSohbetDurumu(ilk, kalici, hesap), sorular };
  return (
    <Sohbet.Provider value={durum}>
      <AsistanaSor.Provider value={durum}>{children}</AsistanaSor.Provider>
    </Sohbet.Provider>
  );
}

export function useSohbet() {
  const durum = useContext(Sohbet);
  if (!durum) throw new Error("Öğrenci sohbeti bulunamadı.");
  return durum;
}

function useSohbetDurumu(ilk: SohbetSayfasi, kalici: boolean, hesap: string) {
  const [mesajlar, setMesajlar] = useState(ilk.mesajlar);
  const [onceki, setOnceki] = useState(ilk.onceki);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [hata, setHata] = useState(false);
  const [bekliyor, setBekliyor] = useState(false);
  const router = useRouter();

  async function eskileriGetir() {
    if (!onceki || yukleniyor) return;
    setYukleniyor(true);
    setHata(false);
    try {
      const cevap = await fetch("/api/asistan?onceki=" + onceki, { cache: "no-store", headers: { "X-Ogrenci": hesap } });
      if (!cevap.ok) throw new Error();
      const sayfa: SohbetSayfasi = await cevap.json();
      setMesajlar((m) => [...sayfa.mesajlar, ...m]);
      setOnceki(sayfa.onceki);
    } catch {
      setHata(true);
    } finally {
      setYukleniyor(false);
    }
  }

  async function sor(soru: string, yanitGelince?: (yanit: AsistanYaniti) => void, komisyona = false) {
    soru = soru.trim();
    if (!soru || soru.length > SORU_UZUNLUGU || bekliyor) return;
    setMesajlar((m) => [...m, { kimden: "ogrenci", metin: soru }]);
    setBekliyor(true);
    let yanit: AsistanYaniti;
    try {
      // Yerel hesap ve onaylı arşiv de sunucuda çözülür. İstemci yalnızca soruyu gönderir.
      const response = await fetch("/api/asistan", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Ogrenci": hesap },
        body: JSON.stringify(komisyona ? { soru, komisyona } : { soru }),
      });
      yanit = await response.json() as AsistanYaniti;
      if (kalici && komisyonListesineGirer(yanit)) router.refresh();
    } catch {
      yanit = { tur: "HATA", metin: ASISTAN_HATASI };
    }
    setMesajlar((m) => [...m, { kimden: "asistan", yanit }]);
    setBekliyor(false);
    yanitGelince?.(yanit);
  }

  /** Önerilen soruların hiçbiri uymadı: ilk soru olduğu gibi komisyona gider. */
  const komisyonaSor = (soru: string) => sor(soru, undefined, true);

  return { mesajlar, bekliyor, sor, komisyonaSor, onceki, eskileriGetir, yukleniyor, hata, kalici };
}

/** `**kalın**` işaretli metni çizer. */
export function ZenginMetin({ metin }: { metin: string }) {
  return (
    <>
      {metin.split(/\*\*(.+?)\*\*/g).map((parca, i) =>
        i % 2 ? (
          <b key={i} className="font-semibold">
            {parca}
          </b>
        ) : (
          <Fragment key={i}>{parca}</Fragment>
        ),
      )}
    </>
  );
}

/** Mesajlar; yeni mesajda en alta kayar. `genis`: asistan sayfasındaki balonsuz düzen. */
export function MesajListesi({
  mesajlar,
  bekliyor,
  genis,
  className,
}: {
  mesajlar: Mesaj[];
  bekliyor: boolean;
  genis?: boolean;
  className?: string;
}) {
  const altRef = useRef<HTMLDivElement>(null);
  const { onceki, eskileriGetir, yukleniyor, hata, kalici, sor, komisyonaSor } = useSohbet();
  const son = mesajlar.at(-1);
  const yakinSorular = (i: number, yanit: AsistanYaniti) => {
    const soran = mesajlar[i - 1];
    if (yanit.tur !== "ONERI" || soran?.kimden !== "ogrenci") return null;
    // Aynı soru sonradan komisyona gittiyse ikinci kez gönderilmez.
    const iletildi = mesajlar.some((m, j) => j > i && m.kimden === "asistan" && m.yanit.tur === "YETKILIYE_AKTARILDI" &&
      (mesajlar[j - 1] as { metin?: string }).metin === soran.metin);
    return <YakinSorular sorular={yanit.sorular} sor={sor} bekliyor={bekliyor}
      komisyonaSor={iletildi ? undefined : () => komisyonaSor(soran.metin)} />;
  };
  useEffect(() => {
    // Yalnızca sohbet alanını kaydır. Eski sayfa eklenince son mesaj değişmez.
    const kutu = altRef.current?.parentElement?.parentElement;
    if (!kutu) return;
    const sonaKay = () => { kutu.scrollTop = kutu.scrollHeight; };
    sonaKay();
    // Dar ekranda gizli duran kart ekran genişleyip görününce de son mesajdan başlar.
    let gizli = kutu.clientHeight === 0;
    const izle = new ResizeObserver(() => {
      if (gizli && kutu.clientHeight > 0) sonaKay();
      gizli = kutu.clientHeight === 0;
    });
    izle.observe(kutu);
    return () => izle.disconnect();
  }, [son]);

  return (
    <div className={clsx("flex flex-col wrap-anywhere", genis ? "gap-5" : "gap-2", className)}>
      {!kalici && <p className="text-xs text-ink-3">Demo modunda sohbet sayfa yenilenene kadar saklanır.</p>}
      {mesajlar.length === 0 && <p className="text-sm text-ink-3">Stajınla ilgili bir soru yaz veya aşağıdaki önerilerden birini seç.</p>}
      {genis && onceki && (
        <button type="button" className="self-center rounded-full px-4 py-2 text-sm text-signal shadow-edge"
          disabled={yukleniyor} onClick={eskileriGetir}>
          {yukleniyor ? "Yükleniyor…" : hata ? "Mesajlar yüklenemedi, tekrar dene" : "Önceki mesajları göster"}
        </button>
      )}
      {mesajlar.map((m, i) =>
        m.kimden === "ogrenci" ? (
          <div
            key={i}
            className={clsx(
              "max-w-[88%] self-end rounded-[20px] rounded-br-md bg-mesaj text-white",
              genis ? "max-w-[78%] px-4 py-3 text-[14.5px]" : "px-3.5 py-2.5 text-[13.5px]",
            )}
          >
            {m.metin}
          </div>
        ) : genis ? (
          <AsistanMesaji key={i} yanit={m.yanit}>{yakinSorular(i, m.yanit)}</AsistanMesaji>
        ) : (
          <AsistanBalonu key={i} yanit={m.yanit}>{yakinSorular(i, m.yanit)}</AsistanBalonu>
        ),
      )}
      {bekliyor && (
        <div className="flex w-16 gap-1 rounded-[20px] rounded-bl-md bg-surface px-3.5 py-3" aria-label="Yanıt yazılıyor">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 animate-bounce rounded-full bg-ink-5" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
      )}
      <div ref={altRef} />
    </div>
  );
}

/** Yanıtın gövdesi: metin, hesap kartı, ek metin, sarı not ve kaynak rozetleri. */
function YanitGovdesi({ yanit, genis }: { yanit: AsistanYaniti; genis?: boolean }) {
  const aktarildi = yanit.tur === "YETKILIYE_AKTARILDI";
  return (
    <>
      {aktarildi && (
        <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-amber">
          <Forward className="size-3.5" /> Komisyona aktarıldı
        </p>
      )}
      <p>
        <ZenginMetin metin={yanit.metin} />
      </p>
      {(yanit.tur === "YANIT" || yanit.tur === "YETKILIYE_AKTARILDI") && <DogrulananAlintilar kaynaklar={yanit.kaynaklar} />}
      {yanit.tur === "YANIT" && (
        <>
          {yanit.hesap && <TakvimKarti hesap={yanit.hesap} genis={genis} />}
          {yanit.ek && (
            <p className="mt-3">
              <ZenginMetin metin={yanit.ek} />
            </p>
          )}
          {yanit.not && (
            <p className="mt-3 flex items-start gap-2 rounded-[14px] bg-amber-bg px-3.5 py-2.5 text-[13px] text-amber">
              <CircleAlert className="mt-px size-4 shrink-0" />
              {yanit.not}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {yanit.kaynaklar.filter((k) => !k.alinti).map((k, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-0.5 text-[12px] text-ink-3 shadow-edge"
              >
                <FileText className="size-3" />
                {k.baslik}
                {k.madde && ` · ${k.madde}`}
              </span>
            ))}
            {yanit.dogrulandi && (
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ok">
                <BadgeCheck className="size-3" /> Komisyon onaylı
              </span>
            )}
          </div>
        </>
      )}
    </>
  );
}

/** Tam anlaşılmayan soruda en yakın sorular; hiçbiri uymuyorsa öğrenci sorusunu komisyona yollar. */
function YakinSorular({ sorular, sor, komisyonaSor, bekliyor }: {
  sorular: string[]; sor: (s: string) => void; komisyonaSor?: () => void; bekliyor: boolean;
}) {
  return (
    <div className="mt-3 flex flex-col gap-1.5">
      {sorular.map((s) => (
        <button key={s} type="button" disabled={bekliyor} onClick={() => sor(s)}
          className="min-h-11 rounded-[14px] bg-card px-3 py-2 text-left text-[13px] font-medium text-signal shadow-edge transition hover:bg-signal-bg disabled:opacity-60">
          {s}
        </button>
      ))}
      {komisyonaSor && (
        <button type="button" disabled={bekliyor} onClick={komisyonaSor}
          className="flex min-h-11 items-center gap-1.5 rounded-[14px] px-3 py-2 text-left text-[13px] text-ink-3 transition hover:bg-card hover:text-ink disabled:opacity-60">
          <Forward className="size-3.5 shrink-0" aria-hidden="true" /> Hiçbiri, komisyona sor
        </button>
      )}
    </div>
  );
}

function DogrulananAlintilar({ kaynaklar }: { kaynaklar?: Kaynak[] }) {
  const alintilar = kaynaklar?.filter((k) => k.alinti) ?? [];
  if (!alintilar.length) return null;
  return (
    <div className="mt-3 flex flex-col gap-2">
      {alintilar.map((k) => (
        <figure key={`${k.baslik}-${k.alinti}`} className="rounded-[14px] bg-card px-3 py-2 shadow-edge">
          <blockquote className="border-l-2 border-signal/45 pl-2.5 text-[13px]">“{k.alinti}”</blockquote>
          <figcaption className="mt-1.5 flex items-center gap-1 text-xs text-ink-5">
            <FileText className="size-3 shrink-0" aria-hidden="true" /> {k.baslik}{k.madde && ` · ${k.madde}`}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function AsistanBalonu({ yanit, children }: { yanit: AsistanYaniti; children?: ReactNode }) {
  return (
    <div
      className={clsx(
        "max-w-[94%] rounded-[20px] rounded-bl-md px-3.5 py-2.5 text-[13.5px]",
        yanit.tur === "YETKILIYE_AKTARILDI" ? "bg-amber-bg text-ink-2" : "bg-surface",
      )}
    >
      <YanitGovdesi yanit={yanit} />
      {children}
    </div>
  );
}

/** Asistan sayfasındaki yanıt: solda logo, balonsuz geniş metin. */
function AsistanMesaji({ yanit, children }: { yanit: AsistanYaniti; children?: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <AsistanIsareti className="mt-0.5 size-[30px]" />
      <div className="min-w-0 max-w-[640px] flex-1 text-[14.5px] leading-relaxed">
        <YanitGovdesi yanit={yanit} genis />
        {children}
      </div>
    </div>
  );
}

const GUN_BASLIK = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];
const isoGun = (d: Date) => d.toISOString().slice(0, 10);

/** Takvim şeridi: başlangıç haftasından bitiş gününe kadar; iş günleri mavi, düşülen tatiller kırmızı. */
export function TakvimKarti({ hesap, genis }: { hesap: TarihHesabi; genis?: boolean }) {
  const tatiller = new Set(hesap.atlananTatiller.map((t) => t.tarih));
  const bas = new Date(`${hesap.baslangic}T00:00:00Z`);
  const ilk = new Date(bas);
  ilk.setUTCDate(ilk.getUTCDate() - ((bas.getUTCDay() + 6) % 7));
  const hucreler: ReactNode[] = [];
  for (const d = new Date(ilk); isoGun(d) <= hesap.bitis; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = isoGun(d);
    const gun = d.getUTCDay();
    const aralikta = iso >= hesap.baslangic;
    const sayilir = gun !== 0 && (gun !== 6 || hesap.cumartesi);
    hucreler.push(
      <span
        key={iso}
        title={aralikta ? iso : undefined}
        className={clsx(
          "grid h-[26px] place-items-center rounded-[8px] font-mono text-[11.5px]",
          !aralikta && "invisible",
          aralikta && iso === hesap.bitis && "bg-signal font-semibold text-white",
          aralikta && iso !== hesap.bitis && tatiller.has(iso) && "font-semibold text-ember shadow-[inset_0_0_0_1.5px_var(--ember)]",
          aralikta && iso !== hesap.bitis && !tatiller.has(iso) && sayilir && "bg-signal-bg text-signal",
          aralikta && !sayilir && "text-ink-5",
        )}
      >
        {d.getUTCDate()}
      </span>,
    );
  }
  const aralik = `${kisa(hesap.baslangic)} – ${kisa(hesap.bitis)} ${hesap.bitis.slice(0, 4)}`;

  return (
    <div
      className={clsx(
        "mt-3 grid rounded-[22px] bg-surface shadow-edge",
        genis ? "gap-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center" : "gap-3 p-3",
      )}
    >
      <div>
        <div className={clsx("grid grid-cols-7", genis ? "w-[236px] gap-1" : "max-w-[220px] gap-[3px]")}>
          {GUN_BASLIK.map((g) => (
            <span key={g} className="text-center text-[10.5px] text-ink-5">
              {g}
            </span>
          ))}
          {hucreler}
        </div>
        <div className="mt-2.5 flex gap-3 text-[11px] text-ink-5">
          <span className="flex items-center gap-1">
            <i className="size-2.5 rounded-[3px] bg-signal-bg" /> iş günü
          </span>
          <span className="flex items-center gap-1">
            <i className="size-2.5 rounded-[3px] shadow-[inset_0_0_0_1.5px_var(--ember)]" /> resmî tatil
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-ink-5">{aralik}</p>
        <p className="text-[26px] font-[650] leading-tight tracking-[-0.03em]">{hesap.isGunu} iş günü</p>
        {hesap.atlananTatiller.map((t) => (
          <p key={t.tarih} className="mt-2 flex items-center gap-2 rounded-full bg-card px-2 py-1 text-[13px] shadow-edge">
            <span className="shrink-0 whitespace-nowrap rounded-full bg-ember-bg px-2 font-mono text-[11.5px] font-semibold text-ember">−1</span>
            <span className="truncate">
              {kisa(t.tarih)} {haftaKisa(t.tarih)} · {t.ad}
            </span>
          </p>
        ))}
        <p className="mt-2.5 flex items-center gap-2 text-[12px] text-ink-5">
          <span className="shrink-0 rounded-md bg-card px-1.5 py-px font-mono text-[10.5px] font-semibold text-ink-3 shadow-edge">HESAP</span>
          Tarih fonksiyonu hesapladı, model değil
        </p>
      </div>
    </div>
  );
}

const kisa = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
const haftaKisa = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { weekday: "short", timeZone: "UTC" });

/** Öneri soruları. */
export function Oneriler({ sorular, sor, dikey = false }: { sorular: string[]; sor: (s: string) => void; dikey?: boolean }) {
  if (dikey) {
    return (
      <div className="flex flex-col gap-1.5">
        {sorular.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => sor(s)}
            className="group flex items-center gap-2 rounded-[14px] bg-surface px-3 py-2 text-left text-[13px] text-ink-3 hover:text-ink hover:shadow-edge"
          >
            <span className="min-w-0 flex-1">{s}</span>
            <ArrowUp className="size-3.5 shrink-0 rotate-45 text-ink-5 group-hover:text-signal" aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {sorular.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => sor(s)}
          className="rounded-full px-3 py-1 text-[12.5px] text-ink-3 shadow-edge-in hover:bg-surface hover:text-ink"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

/** Yazma kutusu: yuvarlak, sağda mavi gönder düğmesi. */
export function SoruKutusu({ sor, bekliyor, ipucu = "Bir şey sor…" }: { sor: (s: string) => void; bekliyor: boolean; ipucu?: string }) {
  const [girdi, setGirdi] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sor(girdi);
        setGirdi("");
      }}
      className="flex h-[50px] items-center rounded-full bg-surface pl-[18px] pr-1.5 focus-within:shadow-[inset_0_0_0_2px_var(--ink)]"
    >
      <input
        value={girdi}
        maxLength={SORU_UZUNLUGU}
        onChange={(e) => setGirdi(e.target.value)}
        placeholder={ipucu}
        aria-label="Asistana sor"
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-5"
      />
      <button
        disabled={!girdi.trim() || bekliyor}
        className="grid size-[38px] place-items-center rounded-full bg-signal text-white transition hover:brightness-110 disabled:opacity-40"
        aria-label="Gönder"
      >
        <ArrowUp className="size-4" />
      </button>
    </form>
  );
}
