"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, CheckCircle2 } from "lucide-react";
import { BelgeYukle } from "@/components/belgeler/belge-yukle";
import { BelgeSurumleri } from "@/components/belgeler/belge-surumleri";
import { Avatar, Buton, Chip, EtiketliGirdi, Panel, PanelBaslik, SayfaBasligi, Segment } from "@/components/ui";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { BASVURU_BELGE_ADI, basvuruOnKontrolu, type OnKontrol, type OnKontrolSeviyesi } from "@/lib/domain/basvuru-onkontrol";
import { DURUM_BILGISI } from "@/lib/domain/durum";
import { bitisTarihiBul } from "@/lib/domain/tarih-ayarlayici";
import type { Basvuru, Belge, BelgeTuru } from "@/lib/domain/types";
import { belgeCapasi, belgeYuklenebilirMi } from "@/lib/belgeler/dosya";
import { HazirBelgeler } from "./hazir-belgeler";

const BELGE_ADI = BASVURU_BELGE_ADI;
const trTarih = (iso: string) => iso.split("-").reverse().join(".");
type Seviye = OnKontrolSeviyesi;

/**
 * Başvuru (UYGULAMA_PLANI 3.2). Varsayılan yol "formu sistem doldursun": öğrenci yalnızca staj
 * bilgilerini girer, bitiş tarihini sistem hesaplar, EK-1 önceden doldurulmuş gelir.
 * Kendi doldurduğu formu yükleyecek öğrenci için bitiş tarihi elle girilir.
 */
export function BasvuruFormu({
  basvuru,
  bugun,
  dosyaYuklemeAcik,
  ilkBaslangic,
  ilkCumartesi,
  canli = false,
  yeni = false,
}: {
  basvuru: Basvuru;
  /** Henüz kaydedilmemiş yeni başvuru: ilk "Taslağı kaydet" kaydı oluşturur. */
  yeni?: boolean;
  /** Veritabanı varsa gönderim sunucuya yazılır; yoksa demo. */
  canli?: boolean;
  bugun: string;
  dosyaYuklemeAcik: boolean;
  /** Asistanın tarih ayarlayıcısından aktarılan tarihler. */
  ilkBaslangic: string;
  ilkCumartesi: "H" | "E";
}) {
  const { ogrenci } = basvuru;
  const [firma, setFirma] = useState(basvuru.firma);
  const [firmaSehir, setFirmaSehir] = useState(basvuru.firmaSehir);
  const [baslangic, setBaslangic] = useState(ilkBaslangic);
  const [cumartesi, setCumartesi] = useState<"H" | "E">(ilkCumartesi);
  const [ucretli, setUcretli] = useState<"ucretli" | "ucretsiz">(basvuru.ucretli ? "ucretli" : "ucretsiz");
  // Kayıtlı taslağın bitişi sistem hesabından farklıysa öğrenci kendi formunu yüklüyordur.
  const [kendiFormum, setKendiFormum] = useState(() =>
    canli && basvuru.durum === "TASLAK" && !yeni && /^\d{4}-\d{2}-\d{2}$/.test(basvuru.baslangic)
      && bitisTarihiBul(basvuru.baslangic, { cumartesi: ilkCumartesi === "E" }).bitis !== basvuru.bitis);
  const [elleBitis, setElleBitis] = useState(basvuru.bitis);
  const [aciklama, setAciklama] = useState("");
  const [demoGonderildi, setDemoGonderildi] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderimHatasi, setGonderimHatasi] = useState("");
  const [taslakMesaji, setTaslakMesaji] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  // Firma yalnızca taslakta değişir: gönderilmiş başvuruda firma kaydını ve gruplarını etkiler.
  const firmaDuzenlenebilir = !canli || basvuru.durum === "TASLAK";
  const router = useRouter();
  // Canlıda ekran başvurunun kayıtlı durumundan gelir: gönderildikten sonra form kapanır.
  const durumGonderilebilir = basvuru.durum === "TASLAK" || basvuru.durum === "DUZELTME_BEKLIYOR";
  const gonderildi = canli ? !durumGonderilebilir : demoGonderildi;

  // Ana sayfadan belge satırına gelindiyse (#belge-…) o satıra kaydır: form istek anında çizildiği
  // için tarayıcının kendi kaydırması satırı bulamayabilir.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id.startsWith("belge-")) document.getElementById(id)?.scrollIntoView({ block: "center" });
  }, []);

  const cmt = cumartesi === "E";
  const onKontrol = useMemo(
    () => basvuruOnKontrolu({ baslangic, cumartesi: cmt, ucretli: ucretli === "ucretli", kendiFormu: kendiFormum, elleBitis, aciklama },
      basvuru.belgeler, bugun),
    [baslangic, cmt, ucretli, kendiFormum, elleBitis, aciklama, basvuru.belgeler, bugun],
  );
  const { bitis, tarihlerGecerli, isGunu, gerekli, kontroller, atlananTatiller: atlanan } = onKontrol;
  const tamGun = isGunu === STAJ_KURALLARI.isGunuSayisi;
  const engel = onKontrol.engel || !firma.trim();
  const uyari = onKontrol.uyari;
  const gonderilebilir = onKontrol.gonderilebilir && !engel && !gonderiliyor;

  /** Taslağı sunucuya yazar; hata metni ya da başarıda `null` döner. */
  async function taslagiYaz(): Promise<string | null> {
    const adres = yeni ? "/api/basvurular" : `/api/basvurular/${encodeURIComponent(basvuru.id)}/taslak`;
    try {
      const yanit = await fetch(adres, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ firma, firmaSehir, baslangic, cumartesi: cmt, ucretli: ucretli === "ucretli", kendiFormu: kendiFormum, elleBitis }),
      });
      if (yanit.ok) return null;
      const veri = (await yanit.json().catch(() => ({}))) as { hata?: string };
      if (yanit.status === 409) router.refresh();
      return veri.hata ?? "Kaydedilemedi. Tekrar dene.";
    } catch {
      return "Sunucuya ulaşılamadı. Tekrar dene.";
    }
  }

  async function taslagiKaydet() {
    if (!canli || kaydediliyor) return;
    setKaydediliyor(true);
    setTaslakMesaji("");
    const sorun = await taslagiYaz();
    setKaydediliyor(false);
    setTaslakMesaji(sorun ?? (yeni ? "Taslak oluşturuldu. Artık belgelerini yükleyebilirsin." : "Taslak kaydedildi."));
    if (!sorun) router.refresh();
  }

  async function gonder() {
    if (!canli) {
      setDemoGonderildi(true);
      return;
    }
    setGonderiliyor(true);
    setGonderimHatasi("");
    try {
      // Taslakta ekrandaki firma ve tarihler önce kaydedilir; gönderim kayıtlı firmayla yapılır.
      if (basvuru.durum === "TASLAK") {
        const sorun = await taslagiYaz();
        if (sorun) {
          setGonderimHatasi(sorun);
          return;
        }
      }
      const yanit = await fetch(`/api/basvurular/${encodeURIComponent(basvuru.id)}/gonder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baslangic, cumartesi: cmt, ucretli: ucretli === "ucretli", kendiFormu: kendiFormum, elleBitis, aciklama }),
      });
      if (!yanit.ok) {
        const veri = (await yanit.json().catch(() => ({}))) as { hata?: string };
        setGonderimHatasi(veri.hata ?? "Gönderilemedi. Tekrar dene.");
        // Başka bir sekmeden gönderilmiş olabilir: güncel durumu göster.
        if (yanit.status === 409) router.refresh();
        return;
      }
      router.refresh();
    } catch {
      setGonderimHatasi("Sunucuya ulaşılamadı. Tekrar dene.");
    } finally {
      setGonderiliyor(false);
    }
  }

  const donemYazisi = `${basvuru.donem.toLocaleLowerCase("tr-TR")} stajı`;
  if (gonderildi) {
    return (
      <>
        <SayfaBasligi baslik="Başvurun gönderildi" aciklama={donemYazisi} />
        <Panel className="mx-auto mt-6 w-full max-w-lg px-8 py-12 text-center">
          <CheckCircle2 className="mx-auto size-10 text-ok" />
          {canli ? (
            <>
              <h2 className="mt-4 text-lg font-semibold">{DURUM_BILGISI[basvuru.durum].etiket}</h2>
              <p className="mt-2 text-ink-3">{DURUM_BILGISI[basvuru.durum].ogrenciMesaji}</p>
              <p className="mt-3 font-mono text-[13px] text-ink-5">
                {basvuru.firma} · {trTarih(basvuru.baslangic)} – {trTarih(basvuru.bitis)}
              </p>
              <Link href="/ogrenci" className="mt-6 inline-flex h-[42px] items-center rounded-full bg-ink px-5 text-sm font-semibold text-white hover:bg-ink-2">
                Özete dön
              </Link>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-lg font-semibold">Komisyon sıraya aldı</h2>
              <p className="mt-2 text-ink-3">
                Karar verildiğinde bildirim alacaksın.
                {uyari && " Yazdığın açıklama komisyona iletildi."}
              </p>
              <Buton className="mt-6" onClick={() => setDemoGonderildi(false)}>
                Forma dön (demo)
              </Buton>
            </>
          )}
        </Panel>
      </>
    );
  }

  return (
    <>
      <SayfaBasligi
        baslik={basvuru.durum === "DUZELTME_BEKLIYOR" ? "Düzeltme istendi" : "Yeni başvuru"}
        aciklama={donemYazisi}
        sag={
          <div className="grid w-full gap-2 sm:flex sm:w-auto">
            <Buton onClick={taslagiKaydet} disabled={canli ? basvuru.durum !== "TASLAK" || kaydediliyor || gonderiliyor : yeni}
              title={canli && basvuru.durum !== "TASLAK" ? "Gönderilmiş başvuru taslak olarak kaydedilmez" : undefined}>
              {kaydediliyor ? "Kaydediliyor…" : canli ? "Taslağı kaydet" : "Taslağı kaydet (demo)"}
            </Buton>
            <Buton varyant="sig" disabled={!gonderilebilir} onClick={gonder}>
              {gonderiliyor ? "Gönderiliyor…" : canli ? "Komisyona gönder" : "Komisyona gönder (demo)"} <ArrowRight className="size-4" />
            </Buton>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Panel className="px-4 py-[22px] sm:px-6">
          <ol className="flex flex-col">
            <FormAdimi no={1} baslik="Bilgilerin" alt="Profilinden alındı; belgelere bu bilgiler yazılır." tamam={Boolean(ogrenci.telefon)}>
              <div className="flex items-center gap-3 rounded-[20px] bg-surface px-3.5 py-3">
                <Avatar ad={`${ogrenci.ad} ${ogrenci.soyad}`} boyut={36} />
                <dl className="grid min-w-0 flex-1 gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
                  <div className="sm:col-span-2"><dt className="sr-only">Ad soyad</dt><dd className="font-semibold">{ogrenci.ad} {ogrenci.soyad}</dd></div>
                  <Bilgi etiket="Numara" deger={ogrenci.numara} mono />
                  <Bilgi etiket="Bölüm" deger={STAJ_KURALLARI.bolum} />
                  <Bilgi etiket="E-posta" deger={ogrenci.eposta} />
                  <Bilgi etiket="Telefon" deger={ogrenci.telefon || "Yok"} mono />
                </dl>
              </div>
              {!ogrenci.telefon && (
                <p className="mt-2 rounded-[18px] bg-amber-bg px-4 py-2.5 text-[13px] text-amber">
                  Belgelere cep telefonun da yazılıyor. <Link href="/ogrenci/hesap" className="font-semibold underline underline-offset-2">Telefonunu ekle</Link>, sonra buradan devam et.
                </p>
              )}
            </FormAdimi>

            <FormAdimi no={2} baslik="Staj bilgileri" alt="Firma ve tarih; bitiş tarihini sistem hesaplar."
              tamam={firma.trim().length > 1 && tarihlerGecerli}>
              {taslakMesaji && (
                <p role="status" className="mb-3 rounded-[18px] bg-surface px-4 py-2.5 text-[13px] text-ink-3">{taslakMesaji}</p>
              )}
              <div className="flex flex-col gap-2.5">
                {firmaDuzenlenebilir ? (
                  <div className={clsx("grid gap-2.5", canli && "sm:grid-cols-[minmax(0,1fr)_200px]")}>
                    <EtiketliGirdi etiket="Firma adı" value={firma} onChange={(e) => setFirma(e.target.value)} dogru={firma.trim().length > 1} />
                    {canli && (
                      <EtiketliGirdi etiket="Firmanın şehri" value={firmaSehir} onChange={(e) => setFirmaSehir(e.target.value)}
                        dogru={firmaSehir.trim().length > 1} />
                    )}
                  </div>
                ) : (
                  <EtiketliGirdi etiket="Firma adı" value={firma} readOnly dogru />
                )}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <EtiketliGirdi etiket="Başlama tarihi" type="date" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} />
                  {kendiFormum ? (
                    <EtiketliGirdi etiket="Bitiş tarihi" type="date" value={elleBitis} onChange={(e) => setElleBitis(e.target.value)} />
                  ) : (
                    <div className="relative h-14 rounded-[18px] bg-signal-bg px-4 pt-6 text-[15px]">
                      <span className="absolute left-4 top-2 text-xs font-medium text-signal">Bitiş tarihi · sistem hesapladı</span>
                      <span className="font-mono">{bitis ? trTarih(bitis) : "—"}</span>
                    </div>
                  )}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <SecimKutusu soru="Cumartesi çalışılacak mı?">
                    <Segment className="w-full" deger={cumartesi} degistir={setCumartesi}
                      secenekler={[{ deger: "H", etiket: "Hayır" }, { deger: "E", etiket: "Evet" }]} />
                  </SecimKutusu>
                  <SecimKutusu soru="Stajdan ücret alacak mısın?" not={ucretli === "ucretli" ? "Ek 2 de hazırlanır." : undefined}>
                    <Segment className="w-full" deger={ucretli} degistir={setUcretli}
                      secenekler={[{ deger: "ucretli", etiket: "Ücretli" }, { deger: "ucretsiz", etiket: "Ücretsiz" }]} />
                  </SecimKutusu>
                </div>
              </div>
            </FormAdimi>

            <FormAdimi no={3} baslik="Belgelerin hazır" alt="Sistem doldurur; sen indirir ya da paylaşırsın.">
              {kendiFormum ? (
                <div className="rounded-[20px] bg-surface px-4 py-3 text-[13px] text-ink-3">
                  Kendi doldurduğun formu yükleyeceksin; 25 maddenin hepsi denetlenecek.{" "}
                  <button className="font-semibold text-signal" onClick={() => setKendiFormum(false)}>
                    Sistem doldursun
                  </button>
                </div>
              ) : (
                <>
                  <HazirBelgeler
                    girdi={{ firma, baslangic, cumartesi: cmt, ucretli: ucretli === "ucretli" }}
                    hazir={tarihlerGecerli && firma.trim().length > 1}
                    eksik="Önce firma adını ve başlangıç tarihini gir."
                  />
                  <p className="mt-2.5 text-[12.5px] text-ink-5">
                    EK-1&apos;i firmaya imzalatıp kaşelet, sonra tarayıp yükle.{canli && " Sağ alttaki form kodu taramada görünmeli."}{" "}
                    <button className="font-medium text-signal" onClick={() => setKendiFormum(true)}>
                      Kendi formumu yükleyeceğim
                    </button>
                  </p>
                </>
              )}
            </FormAdimi>

            <FormAdimi no={4} baslik="İmzalat ve yükle" alt="İmzalı belgeleri tek tek yükle, sonra komisyona gönder." son
              tamam={gerekli.every((tur) => basvuru.belgeler.find((b) => b.tur === tur)?.surumler.at(-1)?.dosyaVarMi)}>
              <div className="flex flex-col gap-2.5">
                {!dosyaYuklemeAcik && <p className="text-[13px] text-ink-5">Dosya yükleme PostgreSQL bağlantısıyla açılır.</p>}
                {yeni && canli && <p className="text-[13px] text-ink-5">Belgeleri yüklemek için önce taslağı kaydet.</p>}
                {yeni && !canli && <p className="text-[13px] text-ink-5">Taslağı kaydetmek için PostgreSQL bağlantısı gerekli.</p>}
                {dosyaYuklemeAcik && !belgeYuklenebilirMi(basvuru.durum, "BASVURU_FORMU") &&
                  <p className="text-[13px] text-ink-5">Bu başvuru aşamasında dosya değiştirilemez.</p>}
                {gerekli.map((tur) => (
                  <BelgeSatiri
                    key={tur}
                    tur={tur}
                    belge={basvuru.belgeler.find((b) => b.tur === tur)}
                    yukleyici={(tur === "BASVURU_FORMU" || tur === "BASVURU_EXCEL" || tur === "EK2_UCRET_FORMU") &&
                      dosyaYuklemeAcik && !yeni && belgeYuklenebilirMi(basvuru.durum, tur) &&
                      <BelgeYukle basvuruId={basvuru.id} tur={tur} ad={BELGE_ADI[tur]} />}
                  />
                ))}
              </div>
            </FormAdimi>
          </ol>
        </Panel>

        <Panel className="flex flex-col self-start">
          <PanelBaslik baslik="Ön kontrol" sag="siz yazdıkça" />
          <div className="flex flex-wrap items-center justify-center gap-5 px-[22px] pb-3.5 pt-2">
            <Halka deger={isGunu} hedef={STAJ_KURALLARI.isGunuSayisi} />
            <div>
              <div className="text-[15px] font-semibold">
                {!tarihlerGecerli ? "Tarih bekleniyor" : tamGun ? "Süre tam uygun" : `${isGunu} iş günü`}
              </div>
              <div className="mt-0.5 text-[13px] text-ink-3">
                {atlanan.length > 0 && `${atlanan.map((t) => t.ad).join(", ")} düşüldü. `}
                Yaz stajı tam {STAJ_KURALLARI.isGunuSayisi} iş günü olmalı{cmt ? "; cumartesiler sayılıyor" : ""}.
              </div>
            </div>
          </div>
          <div className="px-[22px]">
            {kontroller.map((k) => (
              <KontrolSatiri key={k.baslik} kontrol={k} />
            ))}
          </div>

          {!engel && uyari && (
            <div className="px-[22px] pb-[22px] pt-2">
              <label className="text-[13px] font-semibold" htmlFor="aciklama">
                Uyarılara rağmen göndereceksen komisyona açıkla
              </label>
              <textarea
                id="aciklama"
                rows={3}
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Örneğin: Firma stajı salı başlatıyor, pazartesi resmî izin günü."
                className="mt-2 w-full rounded-[18px] bg-card px-3.5 py-3 shadow-edge-in outline-none focus:shadow-[inset_0_0_0_2px_var(--ink)]"
              />
            </div>
          )}
          {engel && <p className="px-[22px] pb-[22px] pt-2 text-[13px] text-ember">Kırmızı maddeler tamamlanmadan gönderilemez.</p>}
          {gonderimHatasi && <p role="alert" className="px-[22px] pb-[22px] pt-2 text-[13px] text-ember">{gonderimHatasi}</p>}
        </Panel>
      </div>
    </>
  );
}

/** Numaralı form adımı: solda numara ve bağlantı çizgisi, sağda içerik. */
function FormAdimi({ no, baslik, alt, tamam, son, children }: {
  no: number; baslik: string; alt: string; tamam?: boolean; son?: boolean; children: React.ReactNode;
}) {
  return (
    <li className="relative flex gap-3.5 sm:gap-4">
      <div className="flex flex-col items-center">
        <span className={clsx("grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold",
          tamam ? "bg-ink text-white" : "bg-card text-ink-3 shadow-edge")}>
          {tamam ? <Check className="size-4" strokeWidth={2.6} aria-label="tamam" /> : no}
        </span>
        {!son && <span className="my-1.5 w-px flex-1 bg-edge" aria-hidden="true" />}
      </div>
      <div className={clsx("min-w-0 flex-1", !son && "pb-7")}>
        <h3 className="pt-1 text-[15px] font-semibold leading-tight">{baslik}</h3>
        <p className="mb-3 mt-0.5 text-[12.5px] text-ink-5">{alt}</p>
        {children}
      </div>
    </li>
  );
}

function Bilgi({ etiket, deger, mono }: { etiket: string; deger: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11.5px] text-ink-5">{etiket}</dt>
      <dd className={clsx("wrap-anywhere", mono && "font-mono")}>{deger || "—"}</dd>
    </div>
  );
}

function SecimKutusu({ soru, not, children }: { soru: string; not?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-[18px] bg-surface px-3.5 py-3">
      <div className="text-[13px] font-semibold">{soru}{not && <span className="ml-1.5 font-normal text-ink-5">{not}</span>}</div>
      {children}
    </div>
  );
}

function SayfaIkonu() {
  return (
    <span className="relative h-[46px] w-[38px] shrink-0 rounded-lg bg-card shadow-edge after:absolute after:inset-x-2 after:top-3 after:h-0.5 after:bg-surface-2 after:shadow-[0_7px_0_var(--surface-2),0_14px_0_var(--surface-2)]" />
  );
}

function BelgeSatiri({ tur, belge, yukleyici }: { tur: BelgeTuru; belge?: Belge; yukleyici?: React.ReactNode }) {
  const dosya = belge?.surumler.at(-1);
  return (
    <div id={belgeCapasi(tur)} className="flex scroll-mt-24 items-start gap-3.5 rounded-[20px] bg-surface px-3.5 py-3 max-sm:flex-wrap">
      <SayfaIkonu />
      <div className="min-w-0 flex-1 max-sm:order-last max-sm:basis-full">
        <div className="font-semibold">{BELGE_ADI[tur]}</div>
        <p className="wrap-anywhere text-[12.5px] text-ink-5">
          {dosya ? `${dosya.dosyaAdi} · v${dosya.surum}${dosya.dosyaVarMi ? "" : " · Örnek kayıt"}` : "Dosya yüklenmedi"}
        </p>
        <BelgeSurumleri belge={belge} />
        {belge?.durum === "DUZELTME" && belge.komisyonNotu && (
          <p className="mt-2 rounded-xl bg-amber-bg px-3 py-2 text-[13px] text-amber">
            <strong>Komisyon notu</strong><br /><span className="wrap-anywhere">{belge.komisyonNotu}</span>
          </p>
        )}
        {yukleyici}
      </div>
      {belge?.durum === "DUZELTME" ? <Chip ton="emb">Düzeltilecek</Chip>
        : dosya?.dosyaVarMi && <Chip ton="ok">Yüklendi</Chip>}
    </div>
  );
}

const SEVIYE: Record<Seviye, { renk: string; isaret: React.ReactNode }> = {
  ok: { renk: "bg-ok text-white", isaret: <Check className="size-3" strokeWidth={3} /> },
  uyari: { renk: "bg-amber text-white", isaret: "!" },
  engel: { renk: "bg-ember text-white", isaret: "×" },
  bekliyor: { renk: "bg-surface-2 text-ink-3", isaret: "…" },
  bilgi: { renk: "bg-signal text-white", isaret: "i" },
};

function KontrolSatiri({ kontrol }: { kontrol: OnKontrol }) {
  const s = SEVIYE[kontrol.seviye];
  return (
    <div className="flex items-start gap-3 border-t border-edge py-[11px] first:border-0">
      <span className={clsx("mt-0.5 grid size-[22px] shrink-0 place-items-center rounded-full text-[11px] font-bold", s.renk)}>
        {s.isaret}
      </span>
      <div>
        <div className={clsx("font-medium", kontrol.seviye === "bekliyor" && "text-ink-5")}>{kontrol.baslik}</div>
        <div className="text-[12.5px] text-ink-5">{kontrol.alt}</div>
      </div>
    </div>
  );
}

/** Halka gösterge: ortada iş günü sayısı. Tam hedefte yeşil, değilse sarı. */
function Halka({ deger, hedef }: { deger: number; hedef: number }) {
  const oran = Math.min(1, deger / hedef);
  const renk = deger === hedef ? "var(--ok)" : "var(--amber)";
  return (
    <div
      className="relative grid size-[132px] shrink-0 place-items-center rounded-full after:absolute after:inset-[11px] after:rounded-full after:bg-card"
      style={{ background: `conic-gradient(${renk} 0 ${oran * 100}%, var(--surface-2) 0)` }}
      role="img"
      aria-label={`${deger} iş günü`}
    >
      <div className="relative z-10 text-center">
        <b className="block text-[40px] font-[650] leading-none tracking-[-0.04em]">{deger}</b>
        <small className="text-xs text-ink-5">iş günü</small>
      </div>
    </div>
  );
}
