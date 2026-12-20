# Staj Takip Sistemi · Prototip

Balıkesir Üniversitesi Bilgisayar Mühendisliği Bölümü için staj başvuru, inceleme ve takip sistemi.
İleri İnternet Programlama dersi projesi.

> Tüm öğrenci ve firma verileri **sentetiktir**. Bu prototipte veritabanı bağlantısı yoktur.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:3000
npx vitest run     # iş kuralları testleri
```

Giriş ekranından bir rol seçerek demo olarak girilir.

### OpenAI yanıtlayıcısı

Node.js 22 veya üstü kullan. Canlı kaynak seçimini denemek için `.env.local` dosyasına
`OPENAI_API_KEY` ekle ve `npm run dev -- --hostname 127.0.0.1` ile yerelde çalıştır.
`OPENAI_MODEL` isteğe bağlıdır. Asistan ve EK-1 denetçisi varsayılan olarak `gpt-6-luna` kullanır. [OpenAI API başlangıç rehberi](https://developers.openai.com/api/docs/quickstart)

Tarih ve kişisel başvuru hesapları yerelde yapılır. Model, soru metni ve ilgili kaynak
parçalarıyla çalışır. Öğrenci bağlamı ve belgeleri API çağrısına eklenmez. Yalnızca sentetik
bilgilerle deneme yap. Geçerli alıntılar kaynak metninden doğrulanır. Anahtar yoksa yerel
hesaplar ve birkaç kaynaklı demo sorusu çalışır.

Aktarılan sorular ve komisyon kararları aynı tarayıcıdaki öğrenci ve komisyon ekranlarında
paylaşılır. Canlı OpenAI çağrısını yalnızca yerel prototipte etkinleştir. Genel dağıtım için
kimlik doğrulama ve paylaşılan veri deposu aşaması beklenir.

## Ekranlar

| Rol | Yol | Ne gösteriyor |
|---|---|---|
| Öğrenci | `/ogrenci` | Durum, 6 aşamalı ilerleme çubuğu, belgeler, bildirimler, sağ altta asistan |
| Öğrenci | `/ogrenci/basvuru` | Form, ücrete göre değişen belge listesi, **canlı ön kontrol**, “yine de gönder” |
| Öğrenci | `/ogrenci/defter` | Staj sonu durumu, defter ve sicil fişi, teslim hazırlığı |
| Öğrenci | `/ogrenci/asistan` | Kaynak alıntıları, tarih hesabı ve soruların komisyon durumu |
| Komisyon | `/komisyon` | Filtreli gelen kutusu (inceleme / düzeltme / büroya hazır / staj sonu) |
| Komisyon | `/komisyon/basvuru/[id]` | Belge + kontrol listesi yan yana, madde tıklanınca alan vurgulanır, karar ve işlem geçmişi |
| Komisyon | `/komisyon/firmalar` | Firma listesi, staj zaman çizelgesi, EK-1 karşılaştırması ve firma bazlı inceleme |
| Komisyon | `/komisyon/sigorta` | Excel önizlemesi, seçim, tek tıkla büroya gönderim, gönderim geçmişi |
| Komisyon | `/komisyon/sorular` | Asistanın aktardığı / doğrulanacak sorular |
| Komisyon | `/komisyon/ayarlar` | Bölüm kuralları ve tatil takvimi |
| Danışman | `/danisman` | Tamamlanan stajlar ve tarayıcıda saklanan not girişi işaretleri |

### Belge yükleme ve PDF önizleme

Dosya yükleme, yerel PostgreSQL bağlantısı varken çalışır. Öğrenci düzenlemeye açık
başvurusuna EK-1 ve EK-2 için PDF, EK-3 için XLSX, staj defteri için PDF yükleyebilir.
PDF için üst sınır 15 MB ve 500 sayfa, XLSX için 5 MB. Sicil fişi kapalı zarfla teslim edilir.
Yükleme akışı için düzeltme bekleyen Zeynep Arslan demo hesabı kullanılabilir.

Her yükleme yeni bir sürüm oluşturur. Dosyalar Git'in izlemediği `.staj-dosyalari/`
klasöründe saklanır. Öğrenci kendi dosyalarını, komisyon bölümündeki incelemeye açılmış
dosyaları görebilir. Komisyon ekranında kayıtlı PDF'ler önizlenebilir, Excel dosyaları indirilebilir.
Yüklenen belgeler OpenAI'a gönderilmez. Demo hesaplarla yalnızca sentetik dosyalar kullan.

## Klasör yapısı

```
src/
  app/                      Sayfalar (Next.js App Router), rol başına bir klasör
  components/
    ui/                     Tasarım bileşenleri (Kart, Buton, Rozet…)
    layout/                 Yan menü ve uygulama kabuğu
    asistan/                Staj asistanı sohbet penceresi
  lib/
    domain/types.ts         Ortak tipler
    domain/durum.ts         Başvuru durum makinesi (kim hangi geçişi yapabilir)
    domain/kurallar.ts      Kesin kurallar: T.C. kimlik, telefon, iş günü, ön kontrol
    config/staj-kurallari.ts  Bölüme özel ayarlar ve tatiller
    asistan/                Yerel tarih hesapları, kaynak doğrulama ve OpenAI yanıtlayıcısı
    mock-data.ts            Sentetik örnek veri
prisma/schema.prisma        Veri modeli taslağı (henüz bağlı değil)
docs/DEVIR.md               Claude ve ChatGPT için ortak devir dosyası (önce bunu okuyun)
docs/UYGULAMA_PLANI.md      Tasarım dili, sayfa haritası, ekranlar ve akışlar
docs/KARARLAR.md            Verilen tasarım kararları ve açık sorular
```
