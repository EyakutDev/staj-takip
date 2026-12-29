"use client";

import { useEffect, useState } from "react";
import { Toast, type ToastIcerik } from "@/components/ui/etkilesim";

const OLAY = "staj-karar-bildirimi";

/** Kararın kaydedildiğini bildirir. Başvuru listeden düşse, sayfa değişse de bildirim ekranda kalır. */
export const karariBildir = (icerik: ToastIcerik) => window.dispatchEvent(new CustomEvent(OLAY, { detail: icerik }));

export function KararBildirimi() {
  const [icerik, setIcerik] = useState<ToastIcerik | null>(null);
  const [kapat] = useState(() => () => setIcerik(null));
  useEffect(() => {
    const goster = (e: Event) => setIcerik((e as CustomEvent<ToastIcerik>).detail);
    window.addEventListener(OLAY, goster);
    return () => window.removeEventListener(OLAY, goster);
  }, []);
  return <Toast icerik={icerik} kapat={kapat} />;
}
