"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Check, Copy, Download, FileSpreadsheet, Link2, Mail, X } from "lucide-react";
import { Buton, Chip, EtiketliGirdi, Segment } from "@/components/ui";
import type { ToastIcerik } from "@/components/ui/etkilesim";
import { HESAP_ROLLERI, ROL_ETIKETI, type HesapRolu, type KisiGirdisi } from "@/lib/kullanici/girdi";
import type { Davet, DenetlenmisKisi, KullaniciSatiri } from "@/lib/kullanici/yonetim";
import { apiIste } from "@/lib/sunucu/api-iste";
import { UNVAN_ONERILERI } from "./unvanlar";

/** Ortada açılan pencere; telefonda alttan gelen tam genişlikte sayfa. Yarım kalan işi korumak için dışına dokununca kapanmaz. */
function Pencere({ baslik, alt, genis, kapat, children }: { baslik: string; alt?: ReactNode; genis?: boolean; kapat: () => void; children: ReactNode }) {
  const kok = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    kok.current?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={kok} onClose={kapat} aria-label={baslik}
      className={clsx("m-auto max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-[26px] bg-card p-0 text-ink shadow-[0_0_0_1px_var(--edge),0_24px_60px_-20px_rgba(0,0,0,.6)] backdrop:bg-black/50",
        "max-sm:mb-0 max-sm:mt-auto max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none", genis ? "sm:w-[min(760px,calc(100vw-2rem))]" : "sm:w-[min(500px,calc(100vw-2rem))]")}>
      <div className="sticky top-0 z-10 flex items-start gap-3 bg-card px-5 pb-3 pt-5 sm:px-6">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-[650] tracking-tight wrap-anywhere">{baslik}</h2>
          {alt && <p className="text-[13px] text-ink-5">{alt}</p>}
        </div>
        <button type="button" onClick={() => kok.current?.close()} aria-label="Pencereyi kapat"
          className="-mr-2 -mt-1.5 grid size-10 shrink-0 place-items-center rounded-full text-ink-5 hover:bg-surface hover:text-ink"><X className="size-[18px]" /></button>
      </div>
      <div className="px-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:px-6">{children}</div>
    </dialog>
  );
}

function Secim({ etiket, children, ...p }: ComponentProps<"select"> & { etiket: string }) {
  return (
    <label className="relative block h-14 rounded-[18px] bg-card px-4 pt-6 shadow-edge-in focus-within:shadow-[inset_0_0_0_2px_var(--ink)]">
      <span className="absolute left-4 top-2 text-xs font-medium text-ink-5">{etiket}</span>
      <select className="-ml-1 w-full bg-card text-[15px] outline-none!" {...p}>{children}</select>
    </label>
  );
}

const Hata = ({ children }: { children?: string }) => <p role="alert" className="text-[13px] font-medium text-ember empty:hidden">{children}</p>;

function Kopyala({ metin, children }: { metin: string; children: string }) {
  const [oldu, setOldu] = useState<boolean>();
  return (
    <Buton type="button" boyut="kucuk" onClick={() => navigator.clipboard.writeText(metin).then(() => setOldu(true), () => setOldu(false))}>
      {oldu ? <Check className="size-3.5 text-ok" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-live="polite">{oldu ? "Kopyalandı" : oldu === false ? "Elle seçip kopyala" : children}</span>
    </Buton>
  );
}

type DavetYaniti = { davetler: Davet[]; epostaGitti: boolean };

/** Oluşan şifre bağlantıları. Bağlantı yalnızca burada bir kez gösterilir; sonra yenisi üretilir. */
function Baglantilar({ davetler, epostaGitti }: DavetYaniti) {
  const tek = davetler.length === 1;
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-[20px] bg-surface p-4">
      <p className="text-[13px] text-ink-3">
        {epostaGitti ? `Şifre bağlantısı ${tek ? davetler[0].eposta : `${davetler.length} kişinin e-postasına`} gönderildi. İstersen` : "Şifre bağlantısını"} buradan kopyalayıp {tek ? "kişiye" : "kişilere"} kendin de verebilirsin.
        7 gün geçerli, bir kez kullanılır; bu pencere kapanınca bir daha gösterilmez.
      </p>
      <ul className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto">
        {davetler.map((d) => (
          <li key={d.id} className="flex items-center gap-3 rounded-[14px] bg-card py-1.5 pl-3.5 pr-1.5">
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-semibold">{d.tamAd}</span>
              <span className="block truncate font-mono text-xs text-ink-5 select-all">{d.baglanti}</span>
            </span>
            <Kopyala metin={d.baglanti}>Kopyala</Kopyala>
          </li>
        ))}
      </ul>
      {!tek && <div><Kopyala metin={davetler.map((d) => `${d.tamAd}\t${d.eposta}\t${d.baglanti}`).join("\n")}>Hepsini kopyala</Kopyala></div>}
    </div>
  );
}

function EpostaSecimi({ secili, degistir }: { secili: boolean; degistir: (d: boolean) => void }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[13px] text-ink-3">
      <input type="checkbox" checked={secili} onChange={(e) => degistir(e.target.checked)} className="size-[18px] accent-[#2c4be0]" />
      Şifre bağlantısını e-postayla da gönder
    </label>
  );
}

const BOS: KisiGirdisi = { rol: "OGRENCI", unvan: "", ad: "", soyad: "", eposta: "", numara: "", danisman: "" };

/** Yeni kişi ya da var olan kişinin bilgileri, bağlantısı ve hesabı. */
export function KisiPenceresi({ kisi, benimHesabim, danismanlar, ogrenciSayisi, kapat, bildir }: {
  kisi?: KullaniciSatiri;
  benimHesabim: boolean;
  danismanlar: KullaniciSatiri[];
  ogrenciSayisi: number;
  kapat: () => void;
  bildir: (t: ToastIcerik) => void;
}) {
  const router = useRouter();
  const [g, setG] = useState<KisiGirdisi>(kisi ? { rol: kisi.rol, unvan: kisi.unvan, ad: kisi.ad, soyad: kisi.soyad, eposta: kisi.eposta, numara: kisi.numara, danisman: kisi.danismanId } : BOS);
  const [eposta, setEposta] = useState(true);
  const [hata, setHata] = useState<string>();
  const [bekliyor, setBekliyor] = useState(false);
  const [davet, setDavet] = useState<DavetYaniti>();
  const [kapatmaSoru, setKapatmaSoru] = useState(false);
  const alan = (ad: keyof KisiGirdisi) => ({ value: g[ad], onChange: (e: { target: { value: string } }) => { setG({ ...g, [ad]: e.target.value }); setHata(undefined); } });
  const kapali = kisi?.durum === "KAPALI";

  async function iste<T extends object>(adres: string, yontem: "POST" | "PATCH", govde: object) {
    setBekliyor(true);
    setHata(undefined);
    const y = await apiIste<T>(adres, yontem, govde);
    setBekliyor(false);
    if (y.hata) { setHata(y.hata); return undefined; }
    router.refresh();
    return y as T;
  }

  async function kaydet(e: FormEvent) {
    e.preventDefault();
    if (!kisi) {
      const y = await iste<DavetYaniti>("/api/kullanicilar", "POST", { kisiler: [g], eposta });
      return y && setDavet(y);
    }
    if (await iste(`/api/kullanicilar/${kisi.id}`, "PATCH", { kisi: g })) {
      bildir({ baslik: "Kaydedildi", alt: `${g.ad} ${g.soyad}` });
      kapat();
    }
  }

  async function baglantiUret(epostayla: boolean) {
    const y = await iste<DavetYaniti>(`/api/kullanicilar/${kisi!.id}/baglanti`, "POST", { eposta: epostayla });
    if (!y) return;
    setDavet(y);
    if (epostayla && !y.epostaGitti) setHata("E-posta gönderilemedi. Bağlantıyı aşağıdan kopyalayıp kişiye kendin verebilirsin.");
  }

  async function etkinlik(etkin: boolean) {
    if (!(await iste(`/api/kullanicilar/${kisi!.id}`, "PATCH", { etkin }))) return;
    bildir({ baslik: etkin ? "Hesap açıldı" : "Hesap kapatıldı", alt: kisi!.tamAd });
    kapat();
  }

  if (!kisi && davet) {
    return (
      <Pencere baslik="Hesap açıldı" alt={davet.davetler[0].tamAd} kapat={kapat}>
        <div className="grid grid-cols-1 gap-3">
          {eposta && !davet.epostaGitti && <Hata>E-posta şu an gönderilemiyor; bağlantıyı kişiye kendin ver.</Hata>}
          <Baglantilar {...davet} />
          <div className="flex gap-2">
            <Buton varyant="sig" onClick={kapat} className="flex-1">Bitti</Buton>
            <Buton onClick={() => { setDavet(undefined); setG({ ...BOS, rol: g.rol, danisman: g.danisman }); }} className="flex-1">Bir kişi daha ekle</Buton>
          </div>
        </div>
      </Pencere>
    );
  }

  return (
    <Pencere baslik={kisi ? kisi.tamAd : "Kişi ekle"} alt={kisi ? ROL_ETIKETI[kisi.rol] : "Hesabı açılır, şifresini kendisi belirler."} kapat={kapat}>
      <form onSubmit={kaydet} noValidate className="grid gap-2.5">
        {!kisi && (
          <Segment<HesapRolu> deger={g.rol} degistir={(rol) => { setG({ ...g, rol }); setHata(undefined); }} koyu={false}
            secenekler={HESAP_ROLLERI.map((r) => ({ deger: r, etiket: ROL_ETIKETI[r] }))} />
        )}
        {g.rol !== "OGRENCI" && (
          <>
            <EtiketliGirdi etiket="Unvan (isteğe bağlı)" list="unvanlar" maxLength={40} autoComplete="off" {...alan("unvan")} />
            <datalist id="unvanlar">{UNVAN_ONERILERI.map((u) => <option key={u} value={u} />)}</datalist>
          </>
        )}
        <div className="grid grid-cols-2 gap-2.5">
          <EtiketliGirdi etiket="Ad" maxLength={60} autoComplete="off" {...alan("ad")} />
          <EtiketliGirdi etiket="Soyad" maxLength={60} autoComplete="off" {...alan("soyad")} />
        </div>
        <EtiketliGirdi etiket="Okul e-postası" type="email" maxLength={200} autoComplete="off" autoCapitalize="none" spellCheck={false} {...alan("eposta")} />
        {g.rol === "OGRENCI" && (
          <>
            <EtiketliGirdi etiket="Öğrenci numarası" inputMode="numeric" maxLength={20} autoComplete="off" {...alan("numara")} />
            <Secim etiket="Danışman" {...alan("danisman")}>
              <option value="">Atanmadı</option>
              {kisi?.danismanId && !danismanlar.some((d) => d.id === kisi.danismanId) && <option value={kisi.danismanId}>{kisi.danisman} (kapalı)</option>}
              {danismanlar.map((d) => <option key={d.id} value={d.id}>{d.tamAd}</option>)}
            </Secim>
          </>
        )}
        {!kisi && <EpostaSecimi secili={eposta} degistir={setEposta} />}
        <Hata>{hata}</Hata>
        <Buton type="submit" varyant="sig" disabled={bekliyor}>{kisi ? "Kaydet" : "Hesabı aç"}</Buton>
      </form>

      {kisi && (
        <div className="mt-5 grid gap-3 border-t border-edge pt-4">
          {davet ? <Baglantilar {...davet} /> : !kapali && (
            <div>
              <h3 className="font-semibold">{kisi.durum === "ETKIN" ? "Şifresini unuttuysa" : "Şifre bağlantısı"}</h3>
              <p className="mb-2.5 text-[13px] text-ink-5">
                {kisi.durum === "ETKIN" ? "Yeni şifre belirleyeceği bir bağlantı ver. O belirleyene kadar eski şifresi çalışır." : "Kişi bu bağlantıyla şifresini belirler ve girer. Yenisi eskisini geçersiz kılar."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Buton disabled={bekliyor} onClick={() => baglantiUret(false)}><Link2 className="size-4" aria-hidden="true" /> Bağlantı oluştur</Buton>
                <Buton disabled={bekliyor} onClick={() => baglantiUret(true)}><Mail className="size-4" aria-hidden="true" /> E-postayla gönder</Buton>
              </div>
            </div>
          )}
          {kapali ? (
            <Buton varyant="sig" disabled={bekliyor} onClick={() => etkinlik(true)}>Hesabı yeniden aç</Buton>
          ) : benimHesabim ? (
            <p className="text-[13px] text-ink-5">Bu senin hesabın; kendi hesabını kapatamazsın.</p>
          ) : kapatmaSoru ? (
            <div role="group" aria-label="Hesabı kapatmayı onayla" className="grid gap-2.5 rounded-[20px] bg-ember-bg p-4">
              <p className="text-[13px] text-ember">
                {kisi.ad} {kisi.soyad} artık giremez, açık oturumu kapanır. Başvuruları ve kayıtları silinmez, hesabı sonra yeniden açabilirsin.
                {ogrenciSayisi > 0 && ` Danışmanı olduğu ${ogrenciSayisi} öğrenciye yeni danışman atamayı unutma.`}
              </p>
              <div className="flex gap-2">
                <Buton varyant="tehlike" disabled={bekliyor} onClick={() => etkinlik(false)} className="flex-1 bg-card">Evet, kapat</Buton>
                <Buton disabled={bekliyor} onClick={() => setKapatmaSoru(false)} className="flex-1">Vazgeç</Buton>
              </div>
            </div>
          ) : (
            <Buton varyant="tehlike" onClick={() => setKapatmaSoru(true)} className="justify-self-start">Hesabı kapat</Buton>
          )}
        </div>
      )}
    </Pencere>
  );
}

type ListeSatiri = DenetlenmisKisi & { satir: number };

/** Excel ya da CSV'den toplu ekleme: dosya seç, satırları gör, onayla. */
export function ExcelPenceresi({ kapat }: { kapat: () => void }) {
  const router = useRouter();
  const [dosyaAdi, setDosyaAdi] = useState("");
  const [satirlar, setSatirlar] = useState<ListeSatiri[]>();
  const [eposta, setEposta] = useState(true);
  const [hata, setHata] = useState<string>();
  const [bekliyor, setBekliyor] = useState(false);
  const [davet, setDavet] = useState<DavetYaniti>();
  const uygun = satirlar?.filter((s) => !s.sorunlar.length) ?? [];
  const sorunlu = (satirlar?.length ?? 0) - uygun.length;

  async function oku(dosya: File | undefined) {
    if (!dosya) return;
    setHata(undefined);
    setSatirlar(undefined);
    setDosyaAdi(dosya.name);
    if (dosya.size > 2 * 1024 * 1024) return setHata("Dosya en fazla 2 MB olabilir.");
    setBekliyor(true);
    const y = await apiIste<{ satirlar: ListeSatiri[] }>("/api/kullanicilar/excel", "POST", dosya);
    setBekliyor(false);
    if (y.hata) setHata(y.hata);
    else setSatirlar(y.satirlar);
  }

  async function ekle() {
    setBekliyor(true);
    setHata(undefined);
    const y = await apiIste<DavetYaniti>("/api/kullanicilar", "POST", { kisiler: uygun.map((s) => s.kisi), eposta });
    setBekliyor(false);
    if (y.hata) return setHata(y.hata);
    setDavet(y as DavetYaniti);
    router.refresh();
  }

  if (davet) {
    return (
      <Pencere baslik={`${davet.davetler.length} hesap açıldı`} genis kapat={kapat}>
        <div className="grid grid-cols-1 gap-3">
          {eposta && !davet.epostaGitti && <Hata>E-posta şu an gönderilemiyor; bağlantıları kişilere kendin ver.</Hata>}
          <Baglantilar {...davet} />
          <Buton varyant="sig" onClick={kapat}>Bitti</Buton>
        </div>
      </Pencere>
    );
  }

  return (
    <Pencere baslik="Excel’den ekle" alt="Önce listeyi görürsün, onaylamadan kimse eklenmez." genis kapat={kapat}>
      <div className="grid grid-cols-1 gap-3">
        <label className="flex min-h-[76px] cursor-pointer items-center gap-3.5 rounded-[20px] border border-dashed border-ink-5/60 px-4 py-3 hover:bg-surface has-focus-visible:shadow-[0_0_0_2px_var(--signal)]"
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void oku(e.dataTransfer.files[0]); }}>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-signal-bg text-signal"><FileSpreadsheet className="size-5" aria-hidden="true" /></span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-semibold">{dosyaAdi || "Excel ya da CSV dosyası seç"}</span>
            <span className="block text-[13px] text-ink-5">{bekliyor && !satirlar ? "Okunuyor…" : dosyaAdi ? "Başka dosya seçmek için dokun" : "Ad, Soyad, E-posta ve Öğrenci no sütunları yeterli"}</span>
          </span>
          <input type="file" accept=".xlsx,.csv" className="sr-only" disabled={bekliyor} onChange={(e) => { void oku(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {!satirlar && (
          <a href="/api/kullanicilar/excel" download className="inline-flex min-h-10 items-center gap-1.5 justify-self-start text-[13px] font-semibold text-signal">
            <Download className="size-4" aria-hidden="true" /> Örnek dosyayı indir
          </a>
        )}
        {satirlar && (
          <>
            <p role="status" className="flex flex-wrap gap-2">
              <Chip ton="ok">{uygun.length} kişi eklenecek</Chip>
              {sorunlu > 0 && <Chip ton="emb">{sorunlu} satır atlanacak</Chip>}
            </p>
            <ul className="max-h-[min(46dvh,380px)] overflow-y-auto rounded-[20px] bg-surface px-4">
              {/* Sorunlu satırlar üstte. */}
              {satirlar.toSorted((a, b) => Number(!a.sorunlar.length) - Number(!b.sorunlar.length)).map((s) => (
                <li key={s.satir} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2 border-b border-edge py-2 text-[13px] last:border-0">
                  <span className="font-mono text-xs leading-5 text-ink-5" title="Dosyadaki satır">{s.satir}</span>
                  <span className="min-w-0">
                    <span className="block truncate"><b className="font-semibold">{[s.kisi.unvan, s.kisi.ad, s.kisi.soyad].filter(Boolean).join(" ") || "Adsız"}</b> <span className="text-ink-5">{ROL_ETIKETI[s.kisi.rol]}{s.kisi.numara && ` · ${s.kisi.numara}`}</span></span>
                    <span className="block truncate text-ink-5">{s.kisi.eposta}{s.danismanAdi && ` · danışmanı ${s.danismanAdi}`}</span>
                    {s.sorunlar.length > 0 && <span className="block font-medium text-ember">{s.sorunlar.join(" ")}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <EpostaSecimi secili={eposta} degistir={setEposta} />
          </>
        )}
        <Hata>{hata}</Hata>
        {satirlar && <Buton varyant="sig" disabled={bekliyor || !uygun.length} onClick={ekle}>{bekliyor ? "Ekleniyor…" : uygun.length ? `${uygun.length} hesabı aç` : "Eklenecek kişi yok"}</Buton>}
      </div>
    </Pencere>
  );
}
