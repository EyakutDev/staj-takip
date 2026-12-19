# Staj Takip Sistemi · Prototip

Balıkesir Üniversitesi Bilgisayar Mühendisliği Bölümü için staj başvuru, inceleme ve takip sistemi.
İleri İnternet Programlama dersi projesi.

> Tüm öğrenci ve firma verileri **sentetiktir**. Veritabanı ve yapay zekâ henüz bağlı değildir.

## Çalıştırma

```bash
npm install
npm run dev        # http://localhost:3000
npx vitest run     # iş kuralları testleri
```

Giriş ekranından bir rol seçerek demo olarak girilir.

## Ekranlar

| Rol | Yol | Ne gösteriyor |
|---|---|---|
| Öğrenci | `/ogrenci` | Durum, 6 aşamalı ilerleme çubuğu, belgeler, bildirimler, sağ altta asistan |
| Öğrenci | `/ogrenci/basvuru` | Form, ücrete göre değişen belge listesi, **canlı ön kontrol**, “yine de gönder” |
| Öğrenci | `/ogrenci/defter` | Staj sonu durumu, defter ve sicil fişi, teslim hazırlığı |
| Komisyon | `/komisyon` | Filtreli gelen kutusu (inceleme / düzeltme / büroya hazır / staj sonu) |
| Komisyon | `/komisyon/basvuru/[id]` | Belge + kontrol listesi yan yana, madde tıklanınca alan vurgulanır, karar ve işlem geçmişi |
| Komisyon | `/komisyon/firmalar` | Firma listesi, staj zaman çizelgesi, EK-1 karşılaştırması ve firma bazlı inceleme |
| Komisyon | `/komisyon/sigorta` | Excel önizlemesi, seçim, tek tıkla büroya gönderim, gönderim geçmişi |
| Komisyon | `/komisyon/sorular` | Asistanın aktardığı / doğrulanacak sorular |
| Komisyon | `/komisyon/ayarlar` | Bölüm kuralları ve tatil takvimi |
| Danışman | `/danisman` | Tamamlanan stajlar ve tarayıcıda saklanan not girişi işaretleri |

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
    asistan/yanitlayici.ts  Asistan arayüzü + şimdilik sahte yanıtlayıcı
    mock-data.ts            Sentetik örnek veri
prisma/schema.prisma        Veri modeli taslağı (henüz bağlı değil)
docs/DEVIR.md               Claude ve ChatGPT için ortak devir dosyası (önce bunu okuyun)
docs/UYGULAMA_PLANI.md      Tasarım dili, sayfa haritası, ekranlar ve akışlar
docs/KARARLAR.md            Verilen tasarım kararları ve açık sorular
```
