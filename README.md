# Staj Takip Sistemi

Balıkesir Üniversitesi Bilgisayar Mühendisliği Bölümü için staj başvuru, inceleme ve takip sistemi.
İleri İnternet Programlama dersi projesi.

> Tüm öğrenci ve firma verileri **sentetiktir**. Giriş demo hesaplarla yapılır; gerçek giriş
> yöntemi (üniversite e-postası, LDAP, e-Devlet) kurumla netleşecek.

## Neler yapıyor

Süreç baştan sona uygulama içinde yürür:

1. **Öğrenci başvurur.** Bitiş tarihini tam 20 iş gününe göre sistem hesaplar; EK-1, EK-2 ve EK-3
   aynı bilgilerden doldurulmuş olarak indirilir.
2. **İmzalı belgeler yüklenir.** EK-1 taraması yerel OCR ile okunur, sistemdeki bilgilerle
   karşılaştırılır.
3. **Komisyon inceler.** Kontrol maddeleri, aynı firmanın diğer formları ve işlem geçmişiyle onaylar
   ya da gerekçesiyle düzeltme ister. Her karar kaydedilir.
4. **Sigorta listesi gider.** Onaylanan öğrencilerin Excel'i büroya e-postayla gönderilir.
5. **Staj günlüğü tutulur.** Not ve fotoğraflardan bölümün Word şablonunda staj defteri üretilir;
   imzalı hali PDF ya da telefon fotoğrafı olarak yüklenip teslim edilir.
6. **Staj sonu.** Komisyon defteri onaylar, danışman OBS'ye not girişini işaretler.

Yanında kaynaklı yanıt veren bir **staj asistanı** (bulamadığını tahmin etmez, komisyona aktarır),
uygulama içi bildirimler, son gün hatırlatmaları ve telefona eklenebilen mobil arayüz var.

## Teknolojiler

Next.js 16, React 19, TypeScript, Tailwind CSS 4, PostgreSQL ve Prisma 7, Vitest. Belgeler için
pdf-lib, pdf.js, Tesseract.js (yerel OCR), ExcelJS ve JSZip; e-posta için Nodemailer; asistan için
OpenAI API (isteğe bağlı).

## Çalıştırma

Node.js 22 veya üstü ve PostgreSQL gerekir.

```bash
npm install
cp .env.example .env.local   # DATABASE_URL ve OTURUM_SIRRI değerlerini doldur
npm run db:deploy            # tabloları oluşturur
npm run db:seed              # demo verisini yazar (DİKKAT: mevcut kayıtları siler)
npm run dev                  # http://localhost:3000
npm test                     # testler
```

`DATABASE_URL` boş bırakılırsa uygulama yalnızca görüntülenebilen örnek veriyle açılır; kayıt
gerektiren işlemler çalışmaz. E-postalar yalnızca bilgisayardaki [Mailpit](https://mailpit.axllent.org)'e
gider, gerçek adreslere gönderilmez. Sunucuya kurulum: `docs/YAYIN.md`.

### OpenAI yanıtlayıcısı

Node.js 22 veya üstü kullan. Canlı kaynak seçimini denemek için `.env.local` dosyasına
`OPENAI_API_KEY` ekle ve `npm run dev -- --hostname 127.0.0.1` ile yerelde çalıştır.
`OPENAI_MODEL` isteğe bağlıdır. Asistan ve EK-1 denetçisi varsayılan olarak `gpt-6-luna` kullanır. [OpenAI API başlangıç rehberi](https://developers.openai.com/api/docs/quickstart)

Tarih ve kişisel başvuru hesapları yerelde yapılır. Model, soru metni ve ilgili kaynak
parçalarıyla çalışır. Öğrenci bağlamı ve belgeleri API çağrısına eklenmez. Yalnızca sentetik
bilgilerle deneme yap. Geçerli alıntılar kaynak metninden doğrulanır. Anahtar yoksa yerel
hesaplar ve birkaç kaynaklı demo sorusu çalışır.

Aktarılan sorular ve komisyon yanıtları veritabanında tutulur. Canlı OpenAI çağrısı yalnızca
`localhost` üzerinden açıldığında yapılır; yayındaki sürüm ücretli istek göndermez.

## Ekranlar

| Rol | Yol | Ne gösteriyor |
|---|---|---|
| Öğrenci | `/ogrenci` | Durum, 6 aşamalı ilerleme çubuğu, belgeler, bildirimler, sağ altta asistan |
| Öğrenci | `/ogrenci/basvuru` | Form, ücrete göre değişen belge listesi, **canlı ön kontrol**, “yine de gönder” |
| Öğrenci | `/ogrenci/defter` | Staj günlüğü ve fotoğraflar, Word defter, yükleme ve teslim |
| Öğrenci | `/ogrenci/asistan` | Kaynak alıntıları, tarih hesabı ve soruların komisyon durumu |
| Komisyon | `/komisyon` | Filtreli gelen kutusu (inceleme / düzeltme / büroya hazır / staj sonu) |
| Komisyon | `/komisyon/basvuru/[id]` | Belge + kontrol listesi yan yana, madde tıklanınca alan vurgulanır, karar ve işlem geçmişi |
| Komisyon | `/komisyon/duzeltme` | Düzeltme beklenen başvurular |
| Komisyon | `/komisyon/staj-sonu` | Teslim edilen defterlerin incelenmesi |
| Komisyon | `/komisyon/ek1-denetim` | EK-1 denetçisinin sentetik örneklerle denenmesi |
| Komisyon | `/komisyon/firmalar` | Firma listesi, staj zaman çizelgesi, EK-1 karşılaştırması ve firma bazlı inceleme |
| Komisyon | `/komisyon/sigorta` | Excel önizlemesi, seçim, tek tıkla büroya gönderim, gönderim geçmişi |
| Komisyon | `/komisyon/sorular` | Asistanın aktardığı / doğrulanacak sorular |
| Komisyon | `/komisyon/ayarlar` | Bölüm kuralları ve tatil takvimi |
| Danışman | `/danisman` | Kendi öğrencilerinin tamamlanan stajları ve OBS'ye not girişi işaretleri |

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
prisma/schema.prisma        Veri modeli ve geçişler (prisma/migrations)
yayin/, Dockerfile, compose.yaml  Sunucuya kurulum (docs/YAYIN.md)
docs/DEVIR.md               Claude ve ChatGPT için ortak devir dosyası (önce bunu okuyun)
docs/UYGULAMA_PLANI.md      Tasarım dili, sayfa haritası, ekranlar ve akışlar
docs/KARARLAR.md            Verilen tasarım kararları ve açık sorular
```
