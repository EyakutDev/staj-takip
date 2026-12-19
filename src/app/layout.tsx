import type { Metadata } from "next";
import { Geist, Geist_Mono, Plus_Jakarta_Sans, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin", "latin-ext"] });
// Tema başlık yazı tipleri: Kurumsal → serif, Kum → Jakarta
const serif = Source_Serif_4({ variable: "--font-serif", subsets: ["latin", "latin-ext"] });
const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Staj Takip · Bilgisayar Mühendisliği",
  description: "Staj başvuru, inceleme ve takip sistemi",
};

// Sayfa çizilmeden önce kayıtlı temayı uygula (tema değişirken yanıp sönmeyi önler)
const temaBetigi = `try{var t=localStorage.getItem("staj-tema");if(t)document.documentElement.dataset.tema=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="tr"
      data-tema="deniz"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${serif.variable} ${jakarta.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaBetigi }} />
      </head>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
