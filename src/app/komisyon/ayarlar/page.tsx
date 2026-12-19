import { Kart, KartBaslik, SayfaBasligi } from "@/components/ui";
import { RESMI_TATILLER_2027, STAJ_KURALLARI } from "@/lib/config/staj-kurallari";

export default function AyarlarSayfasi() {
  return (
    <>
      <SayfaBasligi
        baslik="Ayarlar"
        aciklama="Bölüme özel kurallar. Başka bölüme taşırken yalnızca bu değerler değişir."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Kart>
          <KartBaslik baslik="Staj kuralları" aciklama="Kaynak: EK-1 denetim kuralları (sürüm 1)" />
          <dl className="divide-y divide-cizgi text-sm">
            {[
              ["Bölüm", STAJ_KURALLARI.bolum],
              ["Staj süresi (iş günü)", `tam ${STAJ_KURALLARI.isGunuSayisi}`],
              ["Teslim süresi", `başlangıçtan en az ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce`],
              ["Güncel form sürümü", STAJ_KURALLARI.guncelFormSurumu],
              ["Staj bürosu e-posta", STAJ_KURALLARI.stajBurosuEposta],
            ].map(([k, v]) => (
              <div key={String(k)} className="flex justify-between px-5 py-3">
                <dt className="text-soluk">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Kart>
        <Kart>
          <KartBaslik baslik="Resmî tatiller (2027)" aciklama="Tarih hesabı ve asistan bu listeyi kullanır" />
          <ul className="grid grid-cols-3 gap-2 p-5 font-mono text-xs">
            {RESMI_TATILLER_2027.map((t) => (
              <li key={t} className="rounded-lg bg-zemin px-2 py-1.5 text-center">
                {t}
              </li>
            ))}
          </ul>
        </Kart>
      </div>
    </>
  );
}
