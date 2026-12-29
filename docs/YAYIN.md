# Yayın (demo sürüm)

Yalnızca sentetik veriyle. Gerçek öğrenci verisi, KVKK konusu okulla netleşmeden konmaz. Sunucu
adresi, anahtar ve şifreler bu depoya yazılmaz.

## Nasıl çalışır

- `compose.yaml`: uygulama ve kendi PostgreSQL'i. Dışarıya port açılmaz; yalnızca sunucunun
  kendisinden `127.0.0.1:3100`. Kalıcı veri iki birimdedir: `veritabani`, `dosyalar`.
- `yayin/compose.sunucu.yaml`: uygulamayı ortak Caddy'nin ağına bağlar (`staj-takip-web:3000`).
- `yayin/baslat.sh`: geçişleri uygular, veritabanı **boşsa** ilk veriyi yazar, derler, başlatır. İlk
  veri `DEMO_GIRIS=acik` iken örnek öğrenci ve başvurular, `kapali` iken yalnızca bölüm ve tatillerdir.
  Derleme görüntüde değil ilk açılışta yapılır: önbellekli sayfalar derlemede veritabanından okur,
  veritabanısız derlense ilk ziyaretlerde örnek veri görünürdü. Bu yüzden ilk açılış birkaç dakika
  sürebilir ve her güncellemede site o süre kapalı kalır.
- **Erişim şifresi** (`SITE_SIFRESI`): tanımlıysa bütün site `/erisim` ekranının arkasındadır
  (`src/proxy.ts`, `src/lib/oturum/erisim.ts`). Çerez 30 gün geçerli; şifre değişince hepsi düşer.
  Aynı adresten 10 yanlış denemede 10 dakika bekletir. Yerelde boş bırakılır, kapı yoktur.
- **Kişisel giriş:** herkes e-posta ya da öğrenci numarası ve kendi şifresiyle girer. Şifresiz
  deneme hesapları `DEMO_GIRIS` ile açılıp kapanır (`.env`; `compose.yaml` varsayılanı `acik`).
  **Gerçek kişiler eklenmeden önce `DEMO_GIRIS=kapali` yapılmalı**: açıkken herkes komisyon olarak
  girip bağlantı üretebilir. `OTURUM_SIRRI` yoksa yayında giriş çalışmaz.
- OpenAI anahtarı verilmez, ücretli istek gitmez. E-posta gönderilmez: bildirim e-postaları
  günlüğe hata yazar, "Büroya gönder" hata verir ve öğrenciler listede kalır. Komisyon bu
  durumda Excel'i indirip büroya kendi iletir, "iletildi" olarak işaretler; süreç ilerler.

## Kurulum (sunucuda, kullanıcının onayıyla)

1. Depoyu ayrı bir klasöre koy.
2. `sh yayin/ayarla.sh https://ADRES CADDY_AGI acik` (şifreyi kullanıcı kendisi girer; `.env` yazılır).
   Sonuncu değer: `acik` sunum için, `kapali` gerçek kullanım için (örnek öğrenci hiç yazılmaz).
3. `docker compose up -d --build`, sonra `docker compose ps` ile `healthy` olmasını bekle.
4. Caddyfile'ı yedekle, siteyi ekle, `caddy validate` ile doğrula, Caddy'yi yeniden başlat
   (**sunucudaki bütün siteler birkaç saniye kesilir**, ayrıca onay al):

   ```caddyfile
   ADRES {
       reverse_proxy staj-takip-web:3000
   }
   ```

5. İlk komisyon hesabı (şifre bağlantısını ekrana yazar, 7 gün geçerli):

   ```sh
   docker compose exec uygulama npm run hesap:baglanti -- E-POSTA --komisyon "Doç. Dr. Ad Soyad"
   ```

   Bağlantıyı açıp şifreni belirle; ötekileri Komisyon → Kullanıcılar sayfasından ekle. E-posta
   sunucusu olmadığı sürece davet bağlantıları o sayfadan kopyalanıp kişilere verilir. Kilitlenen bir
   komisyon üyesine de aynı komutla (`--komisyon` olmadan) yeni bağlantı verilir.

### Sunumdan gerçek kullanıma geçiş

`DEMO_GIRIS=kapali` yapmak deneme girişini kapatır ama veritabanındaki örnek öğrencileri **silmez**.
Temiz başlamak için, sunumda girilen her şeyin silineceği bilinerek ve kullanıcının onayıyla:

```sh
docker compose down -v   # veritabanını ve yüklenen dosyaları kalıcı olarak siler
sh yayin/ayarla.sh https://ADRES CADDY_AGI kapali
docker compose up -d --build
```

Sonra 5. adımdaki gibi ilk komisyon hesabı açılır.

### Güncelleme ve durdurma

Güncelleme: yeni kodu koy, `docker compose up -d --build`. Şifre değiştirme: `sh yayin/ayarla.sh`,
sonra `docker compose up -d`. Durdurma: `docker compose down` (`-v` ekleme, kayıtları siler).
