"use client";

import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useContext, useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Building2, CornerDownLeft, FileText, MessageCircle, Search, UserRound, X } from "lucide-react";
import { MENULER } from "@/components/layout/yan-menu";
import { SORU_UZUNLUGU } from "@/lib/asistan/yanitlayici";
import { aramaSonuclari, type AramaKaydi } from "@/lib/domain/arama";
import { AramaRolu, AsistanaSor } from "./arama-baglami";

const METIN = {
  ogrenci: { dugme: "Ara ya da sor", girdi: "Sayfa ara ya da asistana bir soru yaz" },
  komisyon: { dugme: "Öğrenci ya da firma ara", girdi: "Öğrenci adı, numara, firma ya da sayfa" },
};
const IKON = { Sayfa: FileText, Öğrenci: UserRound, Firma: Building2 };

type Satir = AramaKaydi | { tur: "Soru"; soru: string };

/**
 * Üst çubuktaki arama (Ctrl+K, Mac'te ⌘K). Komisyon öğrenci, firma ve sayfa arar; öğrenci sayfa arar ya
 * da yazdığını asistana sorar. Danışmanın tek sayfası olduğu için onda görünmez. Soru yalnızca
 * "Asistana sor" satırı seçilince gider; yazarken istek yapılmaz.
 */
export function AramaKutusu() {
  const rol = useContext(AramaRolu);
  const asistan = useContext(AsistanaSor);
  const router = useRouter();
  const pencere = useRef<HTMLDialogElement>(null);
  const girdi = useRef<HTMLInputElement>(null);
  const kimlik = useId();
  const [arama, setArama] = useState("");
  const [secili, setSecili] = useState(0);
  const [kayitlar, setKayitlar] = useState<AramaKaydi[]>([]);
  const [yukleme, setYukleme] = useState<"yok" | "suruyor" | "hata">("yok");
  const etkin = rol === "ogrenci" || rol === "komisyon";

  async function yukle() {
    setYukleme("suruyor");
    try {
      const yanit = await fetch("/api/arama", { cache: "no-store" });
      if (!yanit.ok) throw new Error();
      setKayitlar((await yanit.json()).kayitlar);
      setYukleme("yok");
    } catch {
      setYukleme("hata");
    }
  }

  function ac() {
    if (!pencere.current || pencere.current.open) return;
    setArama("");
    setSecili(0);
    pencere.current.showModal();
    girdi.current?.focus();
    // Her açılışta tazelenir; bu arada önceki kayıtlar kullanılabilir.
    if (rol === "komisyon") void yukle();
  }

  useEffect(() => {
    if (!etkin) return;
    const tus = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        ac();
      }
    };
    window.addEventListener("keydown", tus);
    return () => window.removeEventListener("keydown", tus);
  });

  if (!etkin) return null;

  const sayfalar = [...MENULER[rol].map((m): AramaKaydi => ({ tur: "Sayfa", baslik: m.etiket, adres: m.href })),
    { tur: "Sayfa", baslik: "Hesabım", alt: "Şifre ve bilgilerin", adres: `/${rol}/hesap` } satisfies AramaKaydi];
  const soru = arama.trim();
  const satirlar: Satir[] = !soru
    ? sayfalar
    : [
        ...aramaSonuclari([...kayitlar, ...sayfalar], soru),
        ...(asistan && !asistan.bekliyor ? [{ tur: "Soru" as const, soru }] : []),
      ];

  function sec(satir: Satir | undefined) {
    if (!satir) return;
    pencere.current?.close();
    if (satir.tur !== "Soru") return router.push(satir.adres);
    asistan?.sor(satir.soru);
    router.push("/ogrenci/asistan");
  }

  function tus(e: ReactKeyboardEvent) {
    // Pencere açıkken arkadaki ekranın kısayolları (J/K, 1/2/3, ⌘↵) çalışmasın.
    e.stopPropagation();
    if (e.nativeEvent.isComposing || e.target !== girdi.current) return;
    const yon = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (yon && satirlar.length) {
      e.preventDefault();
      setSecili((secili + yon + satirlar.length) % satirlar.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      sec(satirlar[secili]);
    }
  }

  const metin = METIN[rol];
  return (
    <>
      <button type="button" onClick={ac} aria-haspopup="dialog"
        className="hidden h-10 w-[280px] items-center gap-2 rounded-full bg-card pl-3.5 pr-2 text-ink-5 shadow-edge hover:text-ink-3 xl:flex">
        <Search className="size-4" aria-hidden="true" />
        {metin.dugme}
        <kbd className="ml-auto rounded-md bg-surface px-1.5 py-px font-mono text-[11px] font-medium text-ink-3">Ctrl K</kbd>
      </button>
      <button type="button" onClick={ac} aria-haspopup="dialog" aria-label={metin.dugme}
        className="grid size-10 place-items-center rounded-full bg-card text-ink-3 shadow-edge hover:text-ink xl:hidden">
        <Search className="size-[18px]" />
      </button>

      <dialog ref={pencere} aria-label={metin.dugme} onKeyDown={tus}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="m-auto mt-[max(12px,env(safe-area-inset-top))] w-[min(560px,calc(100vw-1.5rem))] overflow-hidden rounded-[26px] bg-card p-0 text-ink shadow-[0_0_0_1px_var(--edge),0_24px_60px_-20px_rgba(20,20,40,.45)] backdrop:bg-[rgba(23,24,26,.35)] sm:mt-[12vh]">
        <div className="flex h-14 items-center gap-2.5 border-b border-edge px-4">
          <Search className="size-[18px] shrink-0 text-ink-5" aria-hidden="true" />
          <input
            ref={girdi} value={arama} onChange={(e) => { setArama(e.target.value); setSecili(0); }}
            type="text" enterKeyHint="go" autoComplete="off" spellCheck={false} maxLength={SORU_UZUNLUGU}
            placeholder={metin.girdi} aria-label={metin.girdi}
            role="combobox" aria-expanded="true" aria-controls={`${kimlik}l`} aria-autocomplete="list"
            aria-activedescendant={satirlar.length ? `${kimlik}${secili}` : undefined}
            className="min-w-0 flex-1 bg-transparent text-base outline-none!"
          />
          <button type="button" onClick={() => pencere.current?.close()} aria-label="Aramayı kapat"
            className="grid size-9 shrink-0 place-items-center rounded-full text-ink-5 hover:bg-surface hover:text-ink">
            <X className="size-[18px]" />
          </button>
        </div>
        <ul id={`${kimlik}l`} role="listbox" aria-label="Sonuçlar" className="max-h-[min(56dvh,440px)] overflow-y-auto p-2">
          {satirlar.map((s, i) => {
            const Ikon = s.tur === "Soru" ? MessageCircle : IKON[s.tur];
            return (
              <li key={s.tur === "Soru" ? "soru" : `${s.tur}${s.adres}`} id={`${kimlik}${i}`} role="option" aria-selected={i === secili}
                ref={i === secili ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
                onPointerMove={() => { if (i !== secili) setSecili(i); }} onClick={() => sec(s)}
                className={clsx("flex cursor-pointer items-center gap-3 rounded-[16px] px-2.5 py-2", i === secili && "bg-signal-bg")}>
                <span className={clsx("grid size-9 shrink-0 place-items-center rounded-xl", i === secili ? "bg-signal text-white" : "bg-surface text-ink-3")}>
                  <Ikon className="size-[17px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate font-semibold">{s.tur === "Soru" ? "Asistana sor" : s.baslik}</span>
                  <span className="block truncate text-[13px] text-ink-5">{s.tur === "Soru" ? s.soru : s.alt ?? s.tur}</span>
                </span>
                {i === secili && <CornerDownLeft className="size-4 shrink-0 text-signal max-sm:hidden" aria-hidden="true" />}
              </li>
            );
          })}
        </ul>
        <p role="status" className={clsx("px-5 pb-4 text-[13px] text-ink-5", soru ? "empty:hidden" : "hidden")}>
          {yukleme === "hata" ? "Kayıtlar yüklenemedi. Pencereyi kapatıp yeniden dene."
            : asistan?.bekliyor ? "Asistan önceki soruyu yanıtlıyor. Birazdan yeni soru sorabilirsin."
              : satirlar.length ? null
                : yukleme === "suruyor" ? "Aranıyor…" : "Eşleşen öğrenci, firma ya da sayfa yok."}
        </p>
      </dialog>
    </>
  );
}
