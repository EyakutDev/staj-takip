import { Kart, Rozet, SayfaBasligi, tarihYaz } from "@/components/ui";
import { basvurular } from "@/lib/mock-data";

export default function DanismanSayfasi() {
  const liste = basvurular.filter((b) => b.durum === "TAMAMLANDI");
  return (
    <>
      <SayfaBasligi
        baslik="Not girişi bekleyenler"
        aciklama="Komisyonun tamamladığı stajlar. Notu OBS'ye girdikten sonra işaretleyebilirsin."
      />
      <Kart>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-soluk">
            <tr>
              <th className="px-5 py-3 font-medium">Öğrenci</th>
              <th className="px-5 py-3 font-medium">Firma</th>
              <th className="px-5 py-3 font-medium">Staj tarihleri</th>
              <th className="px-5 py-3 font-medium">OBS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cizgi">
            {liste.map((b) => (
              <tr key={b.id}>
                <td className="px-5 py-3.5">
                  <p className="font-medium">
                    {b.ogrenci.ad} {b.ogrenci.soyad}
                  </p>
                  <p className="text-xs text-soluk">{b.ogrenci.numara}</p>
                </td>
                <td className="px-5 py-3.5">{b.firma}</td>
                <td className="px-5 py-3.5 text-xs">
                  {tarihYaz(b.baslangic)} – {tarihYaz(b.bitis)}
                </td>
                <td className="px-5 py-3.5">
                  <Rozet ton="turuncu">Not bekleniyor</Rozet>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Kart>
      <p className="mt-4 text-xs text-soluk">
        Açık karar: Danışman sadece kendi öğrencilerini mi görecek? OBS entegrasyonu mümkün mü? (Kuruma sorulacak)
      </p>
    </>
  );
}
