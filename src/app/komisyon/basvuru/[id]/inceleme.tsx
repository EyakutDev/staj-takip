"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, Minus, Plus, RotateCcw } from "lucide-react";
import { Avatar, Buton, Chip, Kbd, MaddeCubugu, Panel, tarihYaz, type ChipTonu } from "@/components/ui";
import { DURUM_BILGISI, KARAR_DURUMLARI, komisyonGecisi } from "@/lib/domain/durum";
import { EK1_MADDELERI, type Ek1Okuma } from "@/lib/domain/denetim";
import { firmaOnayiylaEslesir, type FirmaOnaylari } from "@/lib/domain/firmalar";
import type { Basvuru, BasvuruDurumu, Belge, KontrolMaddesi, KontrolSonucu } from "@/lib/domain/types";
import { BelgeGoruntuleyici } from "@/components/belgeler/belge-goruntuleyici";
import { useFirmaKaydi } from "../../firmalar/firma-kaydi";
import { karariBildir } from "../../karar-bildirimi";
import { Ek1Belgesi, GenelBelge, maddeDegeri, maddeNo } from "../../ek1-belgesi";

const SEKME_ADI: Record<Belge["tur"], string> = {
  BASVURU_FORMU: "EK-1",
  BASVURU_EXCEL: "EK-3",
  EK2_UCRET_FORMU: "Ek 2",
  KABUL_BELGESI: "Kabul",
  STAJ_DEFTERI: "Defter",
  SICIL_FISI: "Sicil fişi",
};

type Karar = "SAYILIR" | "SAYILMAZ" | "SOR";
const KARAR_ETIKET: Record<Karar, string> = { SAYILIR: "Sayılır", SAYILMAZ: "Sayılmaz", SOR: "Öğrenciye sor" };

const SONUC_CHIP: Record<Exclude<KontrolSonucu, "TAMAM">, { ton: ChipTonu; metin: string }> = {
  UYARI: { ton: "amb", metin: "Sistem emin değil" },
  OKUNAMADI: { ton: "sig", metin: "Okunamadı" },
  EKSIK: { ton: "emb", metin: "Kurala uymuyor" },
};
const SONUC_DAIRE: Record<KontrolSonucu, string> = { UYARI: "bg-amber", OKUNAMADI: "bg-signal", EKSIK: "bg-ember", TAMAM: "bg-ok" };

const KARAR_TURU_ETIKET = { KURAL: "KURAL", MODEL: "MODEL", MODEL_PDF: "PDF" } as const;
const KARAR_TURU = new Map(EK1_MADDELERI.map((m) => [m.madde, m.kararTuru]));

interface Soru {
  anahtar: string;
  belge: Belge;
  kontrol: KontrolMaddesi;
  madde: number | null;
}

const sadeBaslik = (k: KontrolMaddesi) => k.baslik.replace(/^\d+\.\s*/, "");

const yazili = (e: KeyboardEvent) => {
  const t = e.target as HTMLElement | null;
  return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
};

export function Inceleme({
  basvuru,
  firmaId,
  firmaFormlari,
  onceki,
  sonraki,
  canli = false,
  firmaOnaylari,
}: {
  basvuru: Basvuru;
  /** Veritabanındaki onaylı firma alanları; verilmezse tarayıcı kaydı (demo). */
  firmaOnaylari?: FirmaOnaylari;
  /** Veritabanı varsa karar sunucuya kaydedilir; yoksa yalnızca ekranda (demo). */
  canli?: boolean;
  firmaId?: string;
  /** Aynı firmanın diğer başvurularındaki EK-1 okumaları. */
  firmaFormlari: Ek1Okuma[];
  onceki?: string;
  sonraki?: string;
}) {
  const router = useRouter();
  // Staj sonunda incelenecek belge defterdir; başvuruda EK-1 ile başlanır.
  const [sekme, setSekme] = useState<string>(
    ((basvuru.durum.startsWith("STAJ_SONU") && basvuru.belgeler.find((d) => d.tur === "STAJ_DEFTERI")) || basvuru.belgeler[0])?.id ?? "gecmis",
  );
  const [sorunluGorunum, setSorunluGorunum] = useState(true);
  const [olcek, setOlcek] = useState(1);
  const [aktif, setAktif] = useState<string | null>(null);
  const [kararlar, setKararlar] = useState<Record<string, Karar>>({});
  const [digerleriAcik, setDigerleriAcik] = useState(false);
  const [durum, setDurum] = useState(basvuru.durum);
  const [sonuc, setSonuc] = useState<"onay" | "duzeltme" | null>(null);
  const [gerekceAcik, setGerekceAcik] = useState(false);
  const [gerekce, setGerekce] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [kayitHatasi, setKayitHatasi] = useState<string | null>(null);

  const yerelKayit = useFirmaKaydi(firmaOnaylari ? undefined : firmaId);
  const onaylar = firmaOnaylari ?? yerelKayit.onaylar;
  const sorular = useMemo<Soru[]>(
    () =>
      basvuru.belgeler.flatMap((belge) =>
        belge.kontroller
          .filter((k) => k.sonuc !== "TAMAM")
          .map((kontrol) => ({ anahtar: `${belge.id}:${kontrol.id}`, belge, kontrol, madde: maddeNo(kontrol.id) })),
      ),
    [basvuru],
  );
  const firmaOnayli = sorular.filter((s) => s.belge.tur === "BASVURU_FORMU" && firmaOnayiylaEslesir(basvuru.ek1, s.kontrol, onaylar));
  const incelemeSorulari = sorular.filter((s) => !firmaOnayli.includes(s));
  const tumKontroller = basvuru.belgeler.flatMap((d) => d.kontroller);
  const dogruSayisi = tumKontroller.length - sorular.length;
  const ek1Belge = basvuru.belgeler.find((d) => d.tur === "BASVURU_FORMU");
  const acikSoru = incelemeSorulari.find((s) => s.anahtar === aktif) ?? incelemeSorulari.find((s) => !kararlar[s.anahtar]) ?? null;
  const kararBekleyen = incelemeSorulari.filter((s) => !kararlar[s.anahtar]).length;
  const geriDonenler = incelemeSorulari.filter((s) => kararlar[s.anahtar] && kararlar[s.anahtar] !== "SAYILIR");
  // Başvuru bu ekran açıkken kuyruktan toplu onaylanmış olabilir: güncel kayda da bakılır.
  const kararVerilebilir = KARAR_DURUMLARI.includes(durum) && KARAR_DURUMLARI.includes(basvuru.durum) && !sonuc && !kaydediliyor;
  const onaylanabilir = kararVerilebilir && kararBekleyen === 0 && geriDonenler.length === 0;

  function karar(anahtar: string, k: Karar) {
    const yeni = { ...kararlar, [anahtar]: k };
    setKararlar(yeni);
    // Sıradaki karar bekleyen soruya geç.
    setAktif(incelemeSorulari.find((s) => !yeni[s.anahtar])?.anahtar ?? null);
  }

  /** "Hazır gerekçe": geri çevrilen maddelerden kendiliğinden yazılır, komisyon düzenleyebilir. */
  function hazirGerekce() {
    // "Yüklenen belgeyi incele" maddesinin açıklaması sistemin durum notudur, öğrenciye gerekçe
    // olmaz: bu maddeler hazır metne girmez, komisyon nedeni kendisi yazar.
    return geriDonenler
      .filter((s) => s.kontrol.id !== "yeni-dosya")
      .map((s) => {
        const baslik = s.madde !== null ? `Md. ${s.madde} · ${sadeBaslik(s.kontrol)}` : `${SEKME_ADI[s.belge.tur]} · ${s.kontrol.baslik}`;
        const neden = kararlar[s.anahtar] === "SOR" ? "Bu madde için açıklama yazmanı istiyoruz." : (s.kontrol.aciklama ?? "Kurala uymuyor.");
        return `• ${baslik}: ${neden}`;
      })
      .join("\n");
  }

  async function sonuclandir(tur: "onay" | "duzeltme") {
    if (!canli) {
      setDurum(komisyonGecisi(durum, tur));
      setSonuc(tur);
      setGerekceAcik(false);
      return;
    }
    setKaydediliyor(true);
    setKayitHatasi(null);
    try {
      // Firma onayıyla eşleşen maddeleri sunucu kendi kaydıyla eşleştirip kabul eder (karar 18).
      const maddeler = kararlar;
      const yanit = await fetch(`/api/basvurular/${encodeURIComponent(basvuru.id)}/karar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tur, kararlar: maddeler, ...(tur === "duzeltme" ? { gerekce } : {}) }),
      });
      const veri = (await yanit.json().catch(() => ({}))) as { durum?: BasvuruDurumu; hata?: string };
      if (!yanit.ok || !veri.durum) {
        setKayitHatasi(veri.hata ?? "Karar kaydedilemedi. Tekrar dene.");
        return;
      }
      setDurum(veri.durum);
      setSonuc(tur);
      setGerekceAcik(false);
      const ad = `${basvuru.ogrenci.ad} ${basvuru.ogrenci.soyad}`;
      karariBildir({ baslik: tur === "onay" ? `${ad} onaylandı` : `${ad} için düzeltme istendi`, alt: "Öğrenciye bildirim gitti" });
      router.refresh();
    } catch {
      setKayitHatasi("Sunucuya ulaşılamadı. Tekrar dene.");
    } finally {
      setKaydediliyor(false);
    }
  }

  // Klavye: J/K başvurular arasında, 1/2/3 açık soruya karar, ⌘/Ctrl+Enter onay.
  useEffect(() => {
    function tus(e: KeyboardEvent) {
      if (yazili(e)) return;
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (onaylanabilir) {
          e.preventDefault();
          sonuclandir("onay");
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "j" && sonraki) router.push(sonraki);
      else if (k === "k" && onceki) router.push(onceki);
      else if (acikSoru && kararVerilebilir && ["1", "2", "3"].includes(k))
        karar(acikSoru.anahtar, (["SAYILIR", "SAYILMAZ", "SOR"] as const)[Number(k) - 1]);
    }
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  });

  const belge = basvuru.belgeler.find((d) => d.id === sekme);
  const son = belge?.surumler.at(-1);
  const yuklenenDosya = belge?.surumler.some((s) => s.dosyaVarMi);
  const secim = {
    aktif: acikSoru?.anahtar ?? null,
    sec: (id: string) => {
      setAktif(id);
      if (!sorular.some((s) => s.anahtar === id)) setDigerleriAcik(true);
    },
    sorunlu: sorunluGorunum,
  };
  const o = basvuru.ogrenci;

  return (
    <>
      {/* Orta: belge görüntüleyici */}
      <Panel className="relative flex min-h-[560px] flex-col overflow-hidden bg-surface/60">
        <div className="flex flex-wrap items-center gap-1 px-[18px] pb-3 pt-[18px]">
          {basvuru.belgeler.map((d) => (
            <SekmeDugmesi key={d.id} secili={sekme === d.id} onClick={() => setSekme(d.id)} sorunlu={d.kontroller.some((k) => k.sonuc !== "TAMAM")}>
              {SEKME_ADI[d.tur]}
            </SekmeDugmesi>
          ))}
          <SekmeDugmesi secili={sekme === "gecmis"} onClick={() => setSekme("gecmis")}>
            Geçmiş
          </SekmeDugmesi>
          {belge && son && (
            <span className="ml-auto shrink-0 whitespace-nowrap rounded-full bg-signal-bg px-2.5 py-1.5 text-[13px] font-semibold text-signal">
              v{son.surum} · {tarihYaz(son.yuklenmeTarihi.slice(0, 10)).replace(/ \d{4}$/, "")}
            </span>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-[18px] pb-20">
          {sekme !== "gecmis" && belge?.degisiklikler && belge.degisiklikler.length > 0 && (
            <div className="mb-3 rounded-[20px] bg-card px-4 py-3 shadow-edge">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <Chip ton="ok">
                  v{belge.surumler.length - 1} → v{belge.surumler.length} · {belge.degisiklikler.length} alan değişti
                </Chip>
                <span className="ml-auto text-ink-5">
                  {belge.degisiklikler
                    .map((d) => {
                      const k = belge.kontroller.find((x) => x.id === `md-${d.madde}`);
                      return `Md. ${d.madde} ${k?.sonuc === "TAMAM" ? "artık doğru" : "hâlâ sorunlu"}`;
                    })
                    .join(" · ")}
                </span>
              </div>
              {belge.degisiklikler.map((d) => (
                <div key={d.madde} className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-medium">{d.alan}</span>
                  <span className="rounded-md bg-ember-bg px-1.5 font-mono text-ember line-through">{d.eski || "boş"}</span>
                  <ArrowRight className="size-3.5 text-ink-5" />
                  <span className="rounded-md bg-ok-bg px-1.5 font-mono text-ok">{d.yeni}</span>
                </div>
              ))}
            </div>
          )}

          {sekme === "gecmis" ? (
            <Gecmis basvuru={basvuru} />
          ) : (
            belge && (yuklenenDosya ? <BelgeGoruntuleyici key={belge.id} belge={belge} /> : (
              <div className="kagit rounded-[22px] bg-card px-6 py-7 shadow-edge" style={{ zoom: olcek }}>
                {belge.tur === "BASVURU_FORMU" && basvuru.ek1 ? (
                  <Ek1Belgesi okuma={basvuru.ek1} belge={belge} secim={secim} />
                ) : (
                  <GenelBelge belge={belge} secim={secim} />
                )}
              </div>
            ))
          )}
        </div>

        {sekme !== "gecmis" && !yuklenenDosya && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-ink p-1 text-[13px] font-medium text-white/70 shadow-[0_10px_24px_-10px_rgba(0,0,0,.5)]">
              {[
                { d: true, e: "Sorunlu" },
                { d: false, e: "Tümü" },
              ].map((x) => (
                <button
                  key={x.e}
                  onClick={() => setSorunluGorunum(x.d)}
                  className={clsx("rounded-full px-3.5 py-1.5", sorunluGorunum === x.d && "bg-white/15 text-white")}
                >
                  {x.e}
                </button>
              ))}
              <span className="mx-1 h-4 w-px bg-white/20" />
              <button aria-label="Uzaklaştır" className="grid size-8 place-items-center rounded-full hover:bg-white/10" onClick={() => setOlcek((x) => Math.max(0.8, +(x - 0.1).toFixed(1)))}>
                <Minus className="size-3.5" />
              </button>
              <span className="w-11 text-center font-mono text-xs">{Math.round(olcek * 100)}%</span>
              <button aria-label="Yakınlaştır" className="grid size-8 place-items-center rounded-full hover:bg-white/10" onClick={() => setOlcek((x) => Math.min(1.4, +(x + 0.1).toFixed(1)))}>
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
        )}
      </Panel>

      {/* Sağ: karar paneli */}
      <Panel className="flex min-h-[560px] flex-col overflow-hidden">
        <div className="min-h-0 flex-1 overflow-y-auto px-[22px] pt-[22px]">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px] font-semibold tracking-[-0.02em]">
                {o.ad} {o.soyad}
              </h2>
              <p className="text-[13px] text-ink-5">
                {tarihYaz(basvuru.baslangic).replace(/ \d{4}$/, "")} – {tarihYaz(basvuru.bitis)} · {basvuru.ucretli ? "ücretli" : "ücretsiz"} ·{" "}
                {ek1Belge ? `${ek1Belge.surumler.length}. sürüm` : basvuru.donem}
              </p>
            </div>
            <Chip ton={sonuc === "onay" ? "ok" : sonuc === "duzeltme" ? "emb" : "n"}>{DURUM_BILGISI[durum].etiket}</Chip>
          </div>

          {tumKontroller.length > 0 && (
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-[13px]">
                <span className="font-semibold">{tumKontroller.length} kontrol</span>
                <span className="text-ink-5">
                  {tumKontroller.filter((k) => k.sonuc === "TAMAM").length} doğru
                  {(["UYARI", "OKUNAMADI", "EKSIK"] as const).map((s) => {
                    const n = tumKontroller.filter((k) => k.sonuc === s).length;
                    return n ? ` · ${n} ${{ UYARI: "belirsiz", OKUNAMADI: "okunamadı", EKSIK: "yanlış" }[s]}` : "";
                  })}
                </span>
              </div>
              <MaddeCubugu kalin sonuclar={tumKontroller.map((k) => k.sonuc)} />
            </div>
          )}

          {basvuru.ogrenciAciklamasi && (
            <div className="mt-4 rounded-[18px] bg-signal-bg/60 px-4 py-3 text-[13px]">
              <span className="font-semibold text-signal">Öğrencinin notu · </span>
              {basvuru.ogrenciAciklamasi}
            </div>
          )}
          {durum === "DUZELTME_BEKLIYOR" && !sonuc && (
            <div className="mt-4 rounded-[18px] bg-ember-bg/60 px-4 py-3 text-[13px]">
              <span className="font-semibold text-ember">Öğrenciden istenen düzeltme · </span>
              {basvuru.belgeler.find((d) => d.komisyonNotu)?.komisyonNotu ?? "Not yazılmamış."}
            </div>
          )}

          {durum === "TAMAMLANDI" && !sonuc && (
            <div role="status" className="mt-4 flex items-start gap-3 rounded-[20px] bg-ok-bg px-4 py-3.5 text-[13px] text-ok">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <p><span className="font-semibold">Staj onaylandı</span><br />
                <span className="text-ink-3">{basvuru.notGirildi ? "Danışman notu girdiğini işaretledi." : "Danışmanın not girişi bekleniyor."}</span></p>
            </div>
          )}
          {sonuc && (
            <div className="mt-4 flex items-start gap-3 rounded-[20px] bg-ok-bg px-4 py-3.5 text-[13px] text-ok">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <div className="flex-1">
                <p className="font-semibold">{sonuc === "onay" ? "Onaylandı" : "Düzeltme istendi"}</p>
                <p className="mt-0.5 text-ink-3">
                  Öğrenciye bildirim gitti{canli ? "" : " (demo)"}: “{DURUM_BILGISI[durum].ogrenciMesaji}”
                </p>
                {sonraki && (
                  <Link href={sonraki} className="mt-2 inline-flex items-center gap-1 font-semibold text-signal">
                    Sıradaki başvuru <ArrowRight className="size-3.5" />
                  </Link>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            {firmaOnayli.length > 0 && (
              <div className="rounded-[18px] bg-ok-bg px-3 py-2 text-[13px] text-ok">
                <p className="font-semibold">Firma onayıyla eşleşen alanlar</p>
                <p>{firmaOnayli.map((s) => sadeBaslik(s.kontrol)).join(" · ")}</p>
              </div>
            )}
            {incelemeSorulari.map((s) =>
              s === acikSoru && kararVerilebilir ? (
                <SoruKarti
                  key={s.anahtar}
                  soru={s}
                  okuma={basvuru.ek1}
                  firmaFormlari={firmaFormlari}
                  karar={kararlar[s.anahtar]}
                  sec={(k) => karar(s.anahtar, k)}
                />
              ) : (
                <button
                  key={s.anahtar}
                  onClick={() => setAktif(s.anahtar)}
                  className="flex items-center gap-2.5 rounded-full bg-surface py-2 pl-2 pr-3.5 text-left text-[13px] hover:bg-surface-2"
                >
                  <span className={clsx("grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white", SONUC_DAIRE[s.kontrol.sonuc])}>
                    {s.madde ?? "!"}
                  </span>
                  <span className="flex-1 truncate font-medium">{s.madde === null && `${SEKME_ADI[s.belge.tur]} · `}{sadeBaslik(s.kontrol)}</span>
                  {kararlar[s.anahtar] ? (
                    <Chip ton={kararlar[s.anahtar] === "SAYILIR" ? "ok" : "emb"}>{KARAR_ETIKET[kararlar[s.anahtar]]}</Chip>
                  ) : (
                    <span className="text-ink-5">{SONUC_CHIP[s.kontrol.sonuc as Exclude<KontrolSonucu, "TAMAM">].metin}</span>
                  )}
                </button>
              ),
            )}

            {dogruSayisi > 0 && (
              <div className="rounded-[20px] bg-surface">
                <button onClick={() => setDigerleriAcik((x) => !x)} className="flex w-full items-center gap-3 px-4 py-3 text-[13px]">
                  <span className="font-mono text-ink-3">+{dogruSayisi}</span>
                  <span className="flex-1 text-left font-medium">{sorular.length ? "Diğer maddeler geçti" : "Bütün maddeler geçti"}</span>
                  <span className="text-ink-5">{digerleriAcik ? "Gizle" : "Göster"}</span>
                </button>
                {digerleriAcik && (
                  <ul className="border-t border-edge px-4 py-2 text-[13px]">
                    {basvuru.belgeler.flatMap((d) => d.kontroller.filter((k) => k.sonuc === "TAMAM").map((k) => (
                        <li key={`${d.id}-${k.id}`} className="flex gap-2 py-1">
                          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-ok" />
                          <span>
                            {SEKME_ADI[d.tur]} · {k.baslik}
                            {k.aciklama && <span className="text-ink-5"> · {k.aciklama}</span>}
                          </span>
                        </li>
                      )))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {gerekceAcik && (
            <div className="mt-4">
              <label htmlFor="gerekce" className="text-[13px] font-semibold">
                Öğrencinin göreceği gerekçe
              </label>
              <textarea
                id="gerekce"
                rows={5}
                value={gerekce}
                onChange={(e) => setGerekce(e.target.value)}
                placeholder="Öğrencinin neyi düzeltmesi gerektiğini yazın."
                className="mt-2 w-full rounded-[18px] bg-card px-3.5 py-3 text-[13px] shadow-edge-in outline-none focus:shadow-[inset_0_0_0_2px_var(--ink)]"
              />
              <div className="mt-2 flex gap-2">
                <Buton boyut="kucuk" varyant="hayalet" onClick={() => setGerekceAcik(false)}>
                  Vazgeç
                </Buton>
                <Buton boyut="kucuk" varyant="tehlike" disabled={gerekce.trim().length < 5} onClick={() => sonuclandir("duzeltme")}>
                  <RotateCcw className="size-3.5" /> Düzeltmeye gönder
                </Buton>
              </div>
            </div>
          )}
          {kayitHatasi && (
            <p role="alert" className="mt-4 rounded-[18px] bg-ember-bg px-4 py-3 text-[13px] text-ember">
              {kayitHatasi}
            </p>
          )}
          <div className="h-5" />
        </div>

        {kaydediliyor ? (
          <p className="border-t border-edge px-[22px] py-4 text-center text-[13px] text-ink-5">Karar kaydediliyor…</p>
        ) : kararVerilebilir ? (
          <div className="flex flex-col gap-2 border-t border-edge px-[22px] py-4">
            {kararBekleyen > 0 && <p className="text-center text-xs text-ink-5">{kararBekleyen} kontrol için karar bekleniyor</p>}
            <div className="flex gap-2">
              <Buton
                className="flex-1"
                disabled={gerekceAcik}
                onClick={() => {
                  setGerekce(hazirGerekce());
                  setGerekceAcik(true);
                }}
              >
                Düzeltme iste
              </Buton>
              <Buton varyant="ink" className="flex-[1.4] justify-between" disabled={!onaylanabilir} onClick={() => sonuclandir("onay")}>
                {durum === "STAJ_SONU_INCELEME" ? "Stajı onayla" : "Onayla"} <Kbd koyu>Ctrl ↵</Kbd>
              </Buton>
            </div>
          </div>
        ) : (
          !sonuc && (
            <p className="border-t border-edge px-[22px] py-4 text-center text-[13px] text-ink-5">
              Bu durumda komisyonun vereceği bir karar yok.
            </p>
          )
        )}
      </Panel>
    </>
  );
}

function SekmeDugmesi({ secili, sorunlu, children, onClick }: { secili: boolean; sorunlu?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={clsx(
        "relative shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold",
        secili ? "bg-card text-ink shadow-edge" : "text-ink-3 hover:text-ink",
      )}
    >
      {children}
      {sorunlu && <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-amber" />}
    </button>
  );
}

/** Soru kartı: sistemin emin olmadığı ya da yanlış bulduğu bir madde için komisyona sorulan soru. */
function SoruKarti({
  soru,
  okuma,
  firmaFormlari,
  karar,
  sec,
}: {
  soru: Soru;
  okuma?: Ek1Okuma;
  firmaFormlari: Ek1Okuma[];
  karar?: Karar;
  sec: (k: Karar) => void;
}) {
  const { kontrol, madde } = soru;
  const chip = SONUC_CHIP[kontrol.sonuc as Exclude<KontrolSonucu, "TAMAM">];
  const ad = sadeBaslik(kontrol);
  const deger = okuma && madde !== null ? maddeDegeri(okuma, madde) : "";
  const kararTuru = madde !== null ? KARAR_TURU.get(madde) : undefined;

  const soruMetni =
    kontrol.sonuc === "UYARI" && deger && madde !== 26
      ? `“${deger}” ${ad.toLocaleLowerCase("tr-TR")} olarak sayılır mı?`
      : kontrol.sonuc === "OKUNAMADI"
        ? `${ad} belgede var mı?`
        : madde === 26
          ? "Tarihler yaz dönemine uygun sayılır mı?"
          : madde === null
            ? `“${ad}” sağlanmış sayılır mı?`
            : kontrol.sonuc === "UYARI"
              ? `${ad} uygun sayılır mı?`
          : `${ad} kurala uymuyor. Yine de sayılır mı?`;

  // Aynı firmanın diğer formları: firma alanlarında (md. 5–10, 15–18) karşılaştırma.
  let firmaSatiri: string | null = null;
  if (madde !== null && ((madde >= 5 && madde <= 10) || (madde >= 15 && madde <= 18)) && firmaFormlari.length > 0) {
    const degerler = firmaFormlari.map((f) => maddeDegeri(f, madde)).filter(Boolean);
    const farkli = [...new Set(degerler)];
    if (farkli.length === 1)
      firmaSatiri =
        farkli[0] === deger
          ? `Firmanın diğer ${degerler.length} formunda da aynı`
          : `Firmanın diğer ${degerler.length} formunda “${farkli[0]}” yazıyor`;
    else if (farkli.length > 1) firmaSatiri = `Firmanın diğer formlarında farklı değerler: ${farkli.join(", ")}`;
  }

  return (
    <div className="rounded-[22px] bg-surface p-4">
      <div className="flex items-center gap-2">
        <Chip ton={chip.ton}>
          {madde !== null ? `Md. ${madde} · ` : ""}
          {chip.metin}
        </Chip>
        {kararTuru && (
          <span className="ml-auto rounded bg-card px-1.5 font-mono text-[10px] font-semibold text-ink-3 shadow-edge">{KARAR_TURU_ETIKET[kararTuru]}</span>
        )}
      </div>
      <p className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.01em]">{madde === null && `${SEKME_ADI[soru.belge.tur]} · `}{soruMetni}</p>

      {deger && (
        <div className="mt-3 grid min-h-[84px] place-items-center rounded-[16px] bg-card px-3 py-2 text-center font-serif text-[22px] italic text-[#1f3a93] shadow-edge">
          {deger}
        </div>
      )}
      {kontrol.aciklama && <p className="mt-3 text-[13px] text-ink-3">{kontrol.aciklama}</p>}
      {firmaSatiri && (
        <div className="mt-2.5 flex items-center gap-2 text-[13px]">
          <Chip ton="sig">Aynı firma</Chip>
          <span className="text-ink-3">{firmaSatiri}</span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-1.5">
        {(["SAYILIR", "SAYILMAZ", "SOR"] as const).map((k, i) => (
          <Buton
            key={k}
            boyut="kucuk"
            varyant={karar === k ? "ink" : "beyaz"}
            onClick={() => sec(k)}
            className="h-10 px-2"
            title={`Kısayol: ${i + 1}`}
          >
            {KARAR_ETIKET[k]}
          </Buton>
        ))}
      </div>
    </div>
  );
}

function Gecmis({ basvuru }: { basvuru: Basvuru }) {
  return (
    <div className="rounded-[22px] bg-card px-6 py-5 shadow-edge">
      <ol className="relative flex flex-col gap-4 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-edge">
        {basvuru.gecmis.map((g, i) => (
          <li key={i} className="relative flex gap-4 text-[13px]">
            <span className="relative z-10 mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-card bg-ink-5" />
            <div>
              <p>
                <span className="font-semibold">{g.islem}</span>
                {g.detay && <span className="text-ink-3"> · {g.detay}</span>}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 text-ink-5">
                <Avatar ad={g.kullanici.replace("Komisyon · ", "")} boyut={16} />
                {g.kullanici} · {tarihYaz(g.tarih, true)}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-xs text-ink-5">Kayıt yıllar sonra da erişilebilir.</p>
    </div>
  );
}
