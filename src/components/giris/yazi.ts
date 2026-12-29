import { Newsreader } from "next/font/google";

/** Giriş ve şifre ekranlarının el yazısını andıran italik yazısı; yalnızca bu ekranlarda yüklenir. */
export const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin", "latin-ext"], style: "italic", axes: ["opsz"] });
