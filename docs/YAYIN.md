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
- **Kapı şifresi** (`SITE_SIFRESI`, isteğe bağlı; sunum yayınında **yok**, kullanıcı kararı 30.12.2026):
  boşsa ziyaretçi doğrudan giriş ekranını görür. `DEMO_GIRIS=acik` iken zorunludur, yoksa adresi
  bulan herkes komisyon olabilirdi; `baslat.sh` bu durumda açılmaz. Tanımlıysa bütün site `/erisim` ekranının arkasındadır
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
2. `sh yayin/ayarla.sh https://ADRES CADDY_AGI kapali` (kapı şifresini iki kez boş geç; `.env` yazılır).
   Sonuncu değer: `kapali` yalnızca kişisel giriş, `acik` şifresiz deneme hesapları (kapı şifresi ister).
3. `docker compose build`. **Yalnızca sunumda**, örnek öğrenci ve başvurular da dursun istenirse, ilk
   açılıştan önce bir kez (boş veritabanına yazar; atlanırsa yalnızca bölüm ve tatiller yazılır):

   ```sh
   docker compose run --rm -e DEMO_GIRIS=acik uygulama sh -c "npx prisma migrate deploy && npx tsx prisma/ilk-kurulum.ts"
   ```

   Sonra `docker compose up -d` ve `docker compose ps` ile `healthy` olmasını bekle.
4. Caddyfile'ı yedekle, siteyi dosyanın sonuna ekle (`>>`; dosya bağlı olduğu için yerine yenisi
   konmaz), `caddy validate` ile doğrula, `docker kill -s USR1 CADDY` ile ayarı yenile. Yeniden
   başlatma gerekmez, öteki siteler kesilmez; yine de ortak ayar olduğu için önce onay al:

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
6. Yeniden başlatma denetimi: bir başvuruya karar ver, hiçbir sayfa açmadan
   `docker compose restart uygulama` çalıştır, sonra komisyon listesini aç. Başvuru listede
   **görünmemeli** (`src/lib/veri/acilis.ts`; 30.12.2026'da sunucuda denendi, doğru çalıştı).

### Sunumdan gerçek kullanıma geçiş

Deneme girişinin kapalı olması veritabanındaki örnek öğrencileri **silmez**.
Temiz başlamak için, sunumda girilen her şeyin silineceği bilinerek ve kullanıcının onayıyla:

```sh
sh yayin/yedekle.sh      # vazgeçilirse geri dönebilmek için
docker compose down -v   # veritabanını ve yüklenen dosyaları kalıcı olarak siler
sh yayin/ayarla.sh https://ADRES CADDY_AGI kapali
docker compose up -d --build
```

Sonra 5. adımdaki gibi ilk komisyon hesabı açılır.

### Yedekleme

`sh yayin/yedekle.sh` veritabanını ve yüklenen dosyaları tek dosyada `yedekler/staj-TARIH.tar` olarak
alır; site açık kalır, en yeni 14 yedek saklanır. Her gece için sunucuda `crontab -e` ile (KLASOR:
projenin tam yolu; kullanıcının onayıyla):

```
15 3 * * * cd KLASOR && sh yayin/yedekle.sh >> yedekler/gunluk.txt 2>&1
```

(`yedekler` klasörü ilk elle alınan yedekte oluşur; cron'dan önce bir kez elle çalıştır.)

- **Aynı sunucudaki yedek, sunucu giderse onunla birlikte gider.** Düzenli olarak başka bir yere de
  kopyala (`scp` ile kendi bilgisayarına indirmek yeter).
- Yedek öğrenci bilgisi ve belgeleri içerir, şifrelenmez: yalnızca yetkili kişide dursun, saklama
  süresi okulun KVKK kararına uysun. Depoya ve Docker görüntüsüne girmez.
- `.env` yedeğe girmez. Yeni sunucuda `ayarla.sh` ile yenisi üretilir; kişilerin şifreleri çalışmaya
  devam eder, yalnızca açık oturumlar kapanır.

### Geri yükleme

```sh
sh yayin/geri-yukle.sh yedekler/staj-TARIH.tar
```

O yedekten sonra girilen her şey gider, bu yüzden onay yazısı ister. Önce yedeği denetler, sonra şimdiki
durumu `yedekler/onceki-TARIH.tar` olarak saklar (bunlar kendiliğinden silinmez), en son değiştirir.
Site yeniden derlendiği için birkaç dakika kapalı kalır. Yarıda kesilirse aynı komut yeniden
çalıştırılır. Başka bir sunucuya taşırken önce normal kurulum yapılır, sonra yedek geri yüklenir.

### Güncelleme ve durdurma

Güncelleme: önce `sh yayin/yedekle.sh`, sonra yeni kodu koy, `docker compose up -d --build`. Şifre değiştirme: `sh yayin/ayarla.sh`,
sonra `docker compose up -d`. Durdurma: `docker compose down` (`-v` ekleme, kayıtları siler).
