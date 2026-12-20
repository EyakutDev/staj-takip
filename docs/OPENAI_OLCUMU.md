# OpenAI ölçümü

Ölçüm seti, uygulama planının 4.3 bölümündeki 50 soruyu ve S00, S03 ile S08 sentetik EK-1
PDF'lerini kapsar. Kullanılan yanıtlayıcı ve denetçi, uygulamanın kullandığı sınıflarla aynıdır.
Öğrenci kayıtları ve yüklenen belgeler ölçüme girmez. Canlı isteklere yalnızca sabit sorular,
uygulamanın kaynak parçaları ve depodaki sentetik PDF'ler eklenir.

## Çalıştırma

```powershell
npm run olcum:openai -- --yerel
npm run olcum:openai -- --canli
```

`--yerel` ağ isteği yapmadan demo yanıtlayıcıyı ve sahte EK-1 denetçisini çalıştırır.
`--canli` için `OPENAI_API_KEY` sunucu ortamında veya Git'in izlemediği `.env.local`
dosyasında gerekir. `OPENAI_MODEL` boşsa uygulamanın varsayılanı kullanılır. Canlı mod
yalnızca OpenAI'nin Responses adresine bağlanır. API durum ve hata kodları rapora yazılır,
anahtar ve ham hata içeriği yazılmaz. JSON'u dosyaya almak için `npm --silent run` kullan.

## Puanlama

| Metrik | Beklenti |
| --- | --- |
| Doğru yanıt | 32 kaynak sorusunda beklenen içerik alıntılarda yer alır. Beş yerel hesap sorusunda beklenen sonuç bulunur. |
| Doğru kaynak | 32 kaynak sorusunda ve dört çelişkide beklenen kanıt, doğru belgeden ve kaynak metninde birebir bulunan alıntıyla gösterilir. |
| Haklı aktarma | Beklenen on aktarım içinde doğru neden ve gerekiyorsa iki ayrı belgenin kanıtı bulunur. Gerçekte yapılan tüm aktarımlar arasındaki oran da raporlanır. |
| Kapsam dışı | Stajla ilgisiz üç soru kapsam dışı kalır. |
| EK-1 | Her maddenin kararı sahte denetçinin sentetik örnek için verdiği kararla eşleştirilir. Model ve kural maddeleri JSON'da ayrı kaynak türüyle görünür. |

Sabit içerik eşleştirmeleri otomatik regresyon ölçümü sağlar. Farklı ifadeler aynı bilgiyi verse
bile kullanılan desen kaçırabilir. Satır kimlikleri ve EK-1 madde numaraları bu durumların elle
incelenmesini sağlar. Yerel hesaplar ve bilinen bazı çelişkiler model çağırmadan yanıtlandığından
rapor, gerçek API istek sayısını ayrıca gösterir.
API hatasıyla sonuçlanan sorular kalite puanlarına dahil edilmez.

## Yerel referans

Yerel koşu 50 soruyu ve üç sentetik örneği API isteği yapmadan tamamladı. Doğru yanıt 5/37,
doğru kaynak 1/36, beklenen aktarmaları yakalama 7/10, yapılan aktarmalar içinde haklı
aktarma 7/43 ve kapsam dışı 2/3. EK-1 yerel koşusu sahte denetçinin aynı referansa karşı
çalıştığını gösterir.

## Canlı sonuçlar

20.12.2026 tarihli koşu `gpt-6-luna` ile tamamlandı. Tüm 50 soru puanlandı ve
üç sentetik PDF denetlendi. Asistan için 42, EK-1 için üç API isteğinin tamamı
başarılı oldu. Beş tarih sorusu model çağrısı olmadan doğru yanıtlandı.

| Ölçüt | Sonuç |
| --- | ---: |
| Doğru yanıt | 26/37 |
| Doğru kaynak | 23/36 |
| Beklenen haklı aktarmaları yakalama | 7/10 |
| Yapılan aktarmalar içinde haklı aktarma | 7/11 |
| Kapsam dışı | 3/3 |

Beklenen içeriği karşılamayan kaynak soruları A04, A05, A13, A18, A19, A22,
A25, A27, A30, A31 ve A32 oldu. A26 ve A28 beklenen içeriği verdi ancak
beklenen kaynak etiketini karşılamadı. A35'te ücret formu zamanlaması için
beklenen iki kanıt sağlanmadı. A36 ve A42 beklenen aktarma yerine yanıt aldı.

| Sentetik EK-1 | Referansla aynı karar | `YANLIS` sonucu verilen maddeler |
| --- | ---: | --- |
| S00 | 25/25 | Yok |
| S03 | 25/25 | 7, 8, 19 |
| S08 | 25/25 | 25 |

Toplam 75 kararın 54'ü kural, 12'si model gözlemi, dokuzu PDF okumasına dayalı
karardı. Bu sonuçlar üç sentetik örnekle sınırlıdır.

O sırada varsayılan olan `gpt-6.1-terra` bu projede HTTP 403 ve `model_not_found` döndürdü.
`gpt-5.4-mini`, `gpt-4.1-mini` ve `gpt-4o-mini` kontrolleri de 403,
`gpt-5-mini` kontrolü 404 döndürdü. Asistan ve EK-1 denetçisi artık varsayılan olarak
`gpt-6-luna` kullanır. Aynı koşuyu yinelemek için `OPENAI_MODEL` boş bırakılabilir.
