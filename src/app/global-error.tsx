"use client";

import "./globals.css";
import { HataEkrani } from "@/components/hata-ekrani";

/** Kök yerleşim bile çizilemezse: kendi html ve body etiketleriyle. */
export default function GenelHata({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="tr" data-tema="grafit" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <title>Bir sorun oldu · Staj Takip</title>
        <HataEkrani error={error} retry={retry} />
      </body>
    </html>
  );
}
