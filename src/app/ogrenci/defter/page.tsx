import { BookOpenCheck } from "lucide-react";
import { Kart, SayfaBasligi } from "@/components/ui";

export default function DefterSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Staj defteri" aciklama="Staj bitince defterini tarayıp buradan yükleyeceksin." />
      <Kart className="flex flex-col items-center px-8 py-16 text-center">
        <BookOpenCheck className="size-10 text-slate-300" />
        <p className="mt-4 font-medium">Bu adım staj başladıktan sonra açılır</p>
        <p className="mt-1 max-w-md text-sm text-soluk">
          Faz 5&apos;te: sayfa sayfa yükleme, yapay zekâ özeti ve yalnızca reddedilen sayfaları yeniden yükleme.
        </p>
      </Kart>
    </>
  );
}
