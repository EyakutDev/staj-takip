import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });

// viewportFit: çentikli telefonlarda sayfa kenara kadar uzanır; boşlukları safe-area değişkenleri verir.
export const viewport: Viewport = { themeColor: "#2231dd", viewportFit: "cover" };

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "Staj Takip" },
  title: "Staj Takip · Bilgisayar Mühendisliği",
  description: "Staj başvuru, inceleme ve takip sistemi",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr" data-tema="grafit" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <svg className="brand-line" aria-hidden="true" focusable="false" viewBox="0 0 1000 1000" preserveAspectRatio="none">
          <path d="M -20 1020 C 250 840, 340 640, 520 520 S 800 200, 1020 -20" />
        </svg>
        {children}
      </body>
    </html>
  );
}
