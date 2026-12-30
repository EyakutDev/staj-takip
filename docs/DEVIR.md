# Devir dosyası: projenin güncel durumu

Bu projede Claude (Claude Code) ve ChatGPT (Codex) sırayla çalışır. Bu dosya ikisinin ortak
hafızasıdır. **Her oturumun başında okunur, her küçük adımın sonunda güncellenir.** Sohbet geçmişi
taşınmaz; bir sonraki asistanın bilmesi gereken her şey burada ya da buradan bağlantı verilen
dosyalarda olmalı.

**Depo:** https://github.com/EyakutDev/staj-takip, dal `main`.

## Çalışma kuralları (her iki asistan için)

1. **Başlarken:**
   - `git pull` yap.
   - Bu dosyayı, `docs/UYGULAMA_PLANI.md`, `docs/KARARLAR.md` ve devir günlüğündeki son kaydı oku.
   - `git log --oneline -10` ile son değişikliklere bak.
2. **Aynı anda tek asistan çalışır.** Devretmeden önce her şey commit'lenip push edilmiş olmalı.
3. **Her küçük adımın sonunda** (oturumun sonunu bekleme):
   - Devir günlüğünün en üstüne bir kayıt ekle ya da kendi kaydını güncelle: ne yapıldı, hangi
     dosyalar değişti, testler geçiyor mu, sıradaki adım ne.
   - "Sıradaki işler" listesinde biten maddeyi işaretle.
   - Commit at ve push et. Mesajın başına `[claude]` ya da `[gpt]` yaz.

   Asistanlar kullanım limitlerinin ne zaman dolacağını göremez. Oturum her an kesilebilir; bu
   kural kesildiğinde en fazla yarım adımın kaybolmasını sağlar.
4. **Kararlar** `docs/KARARLAR.md` dosyasına numaralı olarak eklenir; bu dosyaya yalnızca özeti girer.
   Kullanıcının verdiği bir kararı değiştirmeden önce kullanıcıya sorulur.
5. **Veri:** Yalnızca sentetik veri kullanılır (KVKK). Gerçek öğrenci belgesi depoya girmez.
   OpenAI API'ye de yalnızca sentetik belge gönderilir.
6. **Dil:** Arayüz metinleri, belgeler ve commit mesajları Türkçe yazılır. Kod tanımlayıcıları da
   mevcut düzene uyar (`isGunuSay`, `onKontrol` gibi).
7. **Gizli bilgi:** API anahtarı depoya yazılmaz; `.env.local` dosyasında tutulur ve `.gitignore`'dadır.
8. **Yarım kalan iş:** Kod derlenmiyorsa ya da testler kırıksa bu, devir kaydında açıkça yazılır.

## Proje özeti

- **Ne:** Balıkesir Üniversitesi Mühendislik Fakültesi, Bilgisayar Mühendisliği Bölümü için staj
  başvuru ve takip sistemi. "İleri İnternet Programlama" dersi projesi, bireysel.
- **Müşteri:** Doç. Dr. Hüseyin Güneş, bölüm staj komisyonu. Görüşme notları Notion'da,
  "İleri İnternet Proje" sayfasında.
- **Roller:** öğrenci, komisyon, staj bürosu ve danışman.
- **Akış:** Öğrenci EK-1'i (ücretliyse EK-2'yi de) yükler, sistem ön kontrol yapar, komisyon inceleyip
  onaylar, sigorta için Excel listesi büroya gider. Staj sonunda defter ve sicil fişi gelir. Bunlara
  bölümün kaynaklarından yanıt veren bir staj asistanı eşlik eder.
- **Yapay zekâ yaklaşımı:** Önce kesin kurallar (kod), sonra yapay zekâ. Her kontrol kaynağını
  gösterir. Tarih hesabını model değil fonksiyon yapar. Asistan kaynağı yoksa tahmin etmez,
  soruyu komisyona aktarır. Sağlayıcı OpenAI API'dir ve tek bir arayüzün arkasında durur
  (sahte ve OpenAI uygulaması).

## Teknik yığın ve komutlar

- Next.js 16.5.1 (App Router), React 19.3, Tailwind v4, TypeScript, Vitest.
- **Dikkat:** Bu Next.js sürümü eğitim verisindekinden farklı. Kod yazmadan önce
  `node_modules/next/dist/docs/` altındaki ilgili rehber okunur (bkz. `AGENTS.md`).
  - `params` ve `searchParams` Promise'tir.
  - Cache Components açık; çalışma anı verisi `<Suspense>` içinde kullanılır.
  - `PageProps` ve `LayoutProps` global tiplerdir; `tsc` öncesinde `npx next typegen` çalıştırılır.

```bash
npm install
npm run dev                          # http://localhost:3000
npm test                             # vitest
npx next typegen && npx tsc --noEmit # tip kontrolü
npm run lint
npm run build
```

### Veritabanı (iş 8a)

Yerel PostgreSQL 18 (`D:\PostgreSQL\18`, port 5432) üzerinde ayrı bir `staj_takip` veritabanı
(kullanıcı kararı, 20.12.2026). Rolü ve veritabanını kullanıcı oluşturur; şifre `.env.local`'dedir,
depoya girmez (bkz. `.env.example`). `DATABASE_URL` yoksa uygulama sentetik demo veriyle çalışır;
testler, tsc ve build veritabanısız geçer.

```bash
npm run db:deploy   # geçişleri uygular (prisma migrate deploy)
npm run db:seed     # DİKKAT: staj_takip'teki kayıtları silip mock-data.ts ile yeniden yazar
npm run db:migrate  # şema değişince yeni geçiş üretir (prisma migrate dev)
```

- Kurulum (20.12.2026): `staj_takip` rolü ve veritabanı oluşturuldu; şifre rastgele üretilip
  yalnızca `.env.local`'e yazıldı. Bağlantı `127.0.0.1` üzerinden (`localhost` IPv6'ya gidiyor).
- **Güvenlik notu:** `D:\PostgreSQL\18\data\pg_hba.conf`'un ilk satırı
  (`host postgres postgres 127.0.0.1/32 trust`) postgres yöneticisine bu bilgisayardan şifresiz
  girişe izin veriyor. Kurulumda bu kullanıldı, dosya değiştirilmedi. Kaldırıp kaldırmamak
  kullanıcının kararı.
- Prisma istemcisi `src/generated/prisma`'ya üretilir (depoda değil; `postinstall` üretir).
- `prisma migrate reset` ve `db push --accept-data-loss` kullanıcıya sorulmadan çalıştırılmaz.
- Prisma'nın alt parçaları `effect` ve `mysql2`, `package.json` → `overrides` ile düzeltilmiş sürümde
  (29.12.2026). `npm audit fix --force` kullanmayın: Prisma'yı 6'ya, exceljs'i 1.7'ye düşürür.

### E-posta (iş 8d)

Geliştirmede e-postalar yalnızca bilgisayardaki **Mailpit**'e gider: SMTP `127.0.0.1:1025`,
gelen kutusu `http://127.0.0.1:8025`. `src/lib/eposta/gonderici.ts` yerel olmayan bir SMTP
sunucusunu bilerek reddeder (`SMTP_HOST` yalnızca `127.0.0.1`, `localhost`, `::1`); sentetik veri
gerçek adreslere gitmesin. Gerçek gönderim kurumun sunucusu ve kullanıcının onayıyla ayrıca açılır.
Mailpit çalışmıyorsa gönderim "Hata" olarak kaydedilir ve öğrenciler listede kalır.

Mailpit v1.35.1 kurulu (20.12.2026, kullanıcı onayıyla, resmi GitHub sürümü; SHA-256 GitHub'ın
verdiği özetle aynı): `%LOCALAPPDATA%\Programs\mailpit\mailpit.exe`. Yalnızca bu bilgisayara
bağlı başlatın (varsayılanı tüm ağ arayüzlerini dinler):

```powershell
& "$env:LOCALAPPDATA\Programs\mailpit\mailpit.exe" --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025
```

- `exceljs` 4.4.0'ın alt parçaları `unzipper` ve `uuid`, `overrides` ile düzeltilmiş sürümde. Yeni
  unzipper kurulu olmayan `@aws-sdk/client-s3`'ü andığı için `next.config.ts` →
  `serverExternalPackages: ["exceljs"]` şart; kaldırılırsa derleme durur. exceljs Excel **yazar** ve
  yalnızca kendi EK-3 şablonumuzu okur. Kullanıcıdan gelen Excel'i exceljs ile okumayın (`yauzl`).

## Nerede ne var

| Yol | İçerik |
|---|---|
| `src/lib/domain/bicim.ts` | Ortak biçim kuralları: boş değer, E/H, tarih, e-posta, telefon, öğrenci no, TC, ad soyad |
| `src/lib/domain/denetim.ts` | **EK-1 kural denetimi:** madde madde doğru/yanlış/belirsiz ve gerekçe (`ek1KuralDenetimi`) |
| `src/lib/domain/tarih-ayarlayici.ts` | `bitisTarihiBul`: başlangıçtan tam 20 iş günlük bitiş, atlanan tatiller (adlarıyla), takvim penceresi |
| `src/lib/domain/kurallar.ts` | `isGunuSay` (cumartesi seçenekli), takvim penceresi, başvuru ön kontrolü |
| `src/lib/config/akademik-takvim.ts` | Yaz stajı pencereleri 2023–2027 (md. 26) |
| `src/lib/domain/durum.ts` | Başvuru durum makinesi (rol bazlı geçişler) |
| `src/lib/domain/firmalar.ts` | Firma eşleştirmesi, EK-1 firma alanlarının karşılaştırması ve onaylı değer eşleşmesi |
| `src/lib/config/staj-kurallari.ts` | Bölüm ayarları, form sürümleri, yıllara göre adlı tatil takvimi (`tatilTakvimi`, `resmiTatiller`) |
| `src/lib/denetci/` | **EK-1 denetçisi:** ortak arayüz (`Ek1Denetci`), sahte ve OpenAI uygulaması, okunamayan alanların ayrımı |
| `src/lib/sunucu/` | API yolları için ortak istek denetimi (aynı köken, yerel adres, gövde) ve varsayılan model adı |
| `prisma/schema.prisma`, `prisma/migrations/` | Veri modeli (Prisma 7) ve geçişler; `prisma.config.ts` CLI ayarı |
| `src/lib/basvuru/` | **Taslak:** saf kurallar (`taslak-plani.ts`: yeni başvuru açılabilir mi, istek, firma eşleşmesi) ve yazma (`taslak.ts`); API `POST /api/basvurular` (oluştur), `POST /api/basvurular/[id]/taslak` (kaydet). **Öğrenci gönderimi:** saf plan (`gonderim-plani.ts`) ve kilitli yazma (`gonderim.ts`); API `src/app/api/basvurular/[id]/gonder/`. Ön kontrol form ve sunucuda ortak: `src/lib/domain/basvuru-onkontrol.ts` |
| `src/lib/firmalar/` | **Firma notu ve onayı:** grubu sunucuda yeniden hesaplama, bölüm denetimi, girdi denetimi, kayıt (`kayit.ts`); API `src/app/api/firmalar/[id]/{not,onay}/`; ekran kaynağı `komisyon/firmalar/firma-kaydi.ts` (`useFirmaKaydiKaynagi`) |
| `src/lib/komisyon/` | **Komisyon kararı:** kararın etkisini hesaplayan saf plan (`karar-plani.ts`), tek işlemde kayıt (`karar.ts`); API `src/app/api/basvurular/[id]/karar/`; geçiş kuralı `komisyonGecisi` `domain/durum.ts`'de (ekranla ortak) |
| `src/lib/sigorta/` | **Sigorta gönderimi:** Excel üretimi (`excel.ts`), seçim, satır kilidi, e-posta ve kayıt akışı (`gonderim.ts`); API `src/app/api/sigorta/` (gönder, `excel/` önizleme) |
| `src/lib/eposta/` | **E-posta:** nodemailer ile yalnızca yerel Mailpit'e gönderim (`gonderici.ts`); öğrenci bildirimlerinin e-postası (`bildirim-epostasi.ts` saf, `bildirim-gonderici.ts` `after` ile) |
| `src/app/api/bildirimler/`, `src/components/bildirim/` | **Bildirim zili:** liste ve okundu API'si, istemci zil bileşeni |
| `src/lib/basvuru/staj-asamasi*.ts` | **Staja başlama ve defter teslimi:** saf plan ve kilitli yazma; API `src/app/api/basvurular/[id]/staj/` |
| `src/lib/danisman/` | **Danışman not işareti:** saf plan (`not-plani.ts`) ve yazma; API `src/app/api/basvurular/[id]/not/` |
| `src/lib/oturum/` | **Oturum:** imzalı çerez jetonu (`jeton.ts`, proxy ile ortak), `gecerliKullanici`/`rolGerekli` (`sunucu.ts`); şifre özeti (`sifre.ts`, scrypt), tek kullanımlık bağlantı (`baglanti.ts`), giriş ve deneme sınırı (`giris.ts`); yollar `src/app/giris/`, `src/app/sifre/`, çıkış `src/app/cikis/route.ts`, kapı `src/proxy.ts` |
| `src/components/giris/` | **Giriş ekranı:** sahne ve form (`giris-ekrani.tsx`), şifre belirleme (`sifre-ekrani.tsx`), hareketler (`hareket.ts`), addan imza çizimi (`imza.ts`) |
| `src/lib/kullanici/` | **Hesap yönetimi:** kişi kuralları (`girdi.ts`), Excel/CSV okuma (`tablo.ts`, yauzl), ekleme, düzenleme, kapatma, davet (`yonetim.ts`); API `src/app/api/kullanicilar/`; ekran `src/app/komisyon/kullanicilar/`; kişinin kendi sayfası `src/components/hesap/` |
| `src/lib/veri/` | **Veri deposu:** `VeriDeposu` arayüzü, sahte (mock-data) ve Prisma uygulaması, `veriDeposu()` seçici, demo aktarımı (seed), zaman dönüşümü; ekranların okuduğu önbellekli işlevler `okuma.ts` |
| `src/lib/asistan/` | Asistan arayüzü, yerel tarih hesabı, kaynak seçimi ve doğrulaması; soru gruplama (`soru-plani.ts`) ve veritabanına yazma (`soru-yazici.ts`); komisyon yanıtı API `src/app/api/sorular/[id]/` |
| `src/lib/mock-data.ts` | Sentetik başvurular (Bilgisayar Müh.). EK-1 kontrolleri kural denetiminden hesaplanır |
| `src/lib/ornek-ek1.ts` | Sentetik EK-1 okumaları: 1 doğru form + bilerek hatalı 12 örnek (S00–S12), beklenen yanlış maddeleriyle |
| `src/app/{ogrenci,komisyon,danisman}` | Sayfalar |
| `docs/UYGULAMA_PLANI.md` | **Uygulamanın nasıl olacağı:** tasarım dili, sayfa haritası, ekran ekran içerik, akışlar |
| `docs/denetim_kurallari.html` | **EK-1 denetim kuralları, 25 madde (asıl kural kaynağı)** |
| `docs/kaynaklar/KAYNAKLAR.md` | Bölüm, fakülte ve takvim belgeleri, özetleri ve **kaynaklar arası çelişkiler** |
| `docs/kaynaklar/metin/` | Asistanın okuyacağı düz metin kaynaklar |
| `docs/KARARLAR.md` | Numaralı kararlar (1–24), varsayımlar, kuruma sorulacaklar |
| `docs/tasarim-yonleri/k-canli.html` | **Seçilen tasarım (K · Canlı).** 7 ekran: ogrenci, basvuru, komisyon, firma, sigorta, asistan, sorular |
| `docs/tasarim-yonleri/k-canli-*.png` | Bu 7 ekranın görüntüleri (1440×900) |
| `docs/tasarim-yonleri/*.html` | Elenen tasarım yönleri (A–J), yalnızca arşiv |

## Kesinleşen başlıca kararlar (ayrıntı: KARARLAR.md)

- Kurallar `docs/denetim_kurallari.html` belgesine göre yazılır. Her madde doğru, yanlış ya da
  belirsiz sonuç verir ve gerekçe yazar. Belirsiz olanlar komisyona gider.
- Yaz stajı tam 20 iş günüdür. Resmî ve dinî bayramlar düşülür. Cumartesi alanı "E" ise cumartesi
  iş günü sayılır ve cumartesiye denk gelen tatil de düşülür.
- Öğrenci ücretli ya da ücretsiz seçer. Ücretliyse EK-2 istenir ve denetlenir. EK-3 Excel listesi
  her başvuruda istenir.
- Yapay zekâ için OpenAI API kullanılır; yerel model yok.
- Islaklık kontrolü öncelikli değil; önce imza ve kaşenin varlığına bakılır.
- Yeniden yüklenen belgede değişen alanlar listelenir; sürgülü karşılaştırma yok.
- Komisyon için firma filtresi ve firma sayfası var. Firma alanları formlar arasında karşılaştırılır.
- Asistan yalnızca fakülte kaynaklarından yanıt verir, alıntısı doğrulanmayan yanıtı göstermez.
  Komisyonun onayladığı yanıtlar arşive girer.
- Tasarım K yönüyle yapılır, tema seçici kaldırılacak.
- Kullanıcının onayladığı pratikleştirmeler: formu sistemin doldurması, otomatik bitiş tarihi,
  toplu onay ve hazır gerekçe.

## Şu anki durum

**Özet (21.12.2026, Codex):** Yerel PostgreSQL ile süreç baştan sona arayüzden işliyor:
taslak → EK-1 PDF ve OCR karşılaştırması → belgeler → komisyon kararı (düzeltme döngüsüyle) →
sigorta (Excel + Mailpit) → öğrencinin "Staja başladım"ı → defter yükleme ve teslimi → staj
sonu kararı → danışman not işareti. Bildirim zili gerçek; öğrenciye kararlar e-postayla da
gider (yalnızca Mailpit). Asistan soruları, komisyon yanıtları ve danışman işaretleri
veritabanında. Bölüm komisyonu başvuru, defter ve aktarılan soru bildirimlerini zilde görüyor.
Öğrenci sohbet geçmişi PostgreSQL’de hesap bazında saklanıyor.
390 test, tür kontrolü, lint ve iki derleme geçti. PWA manifesti ve ikonlar hazır.
Uygulama 30.12.2026'dan beri yayında (iş 58). Aşağıdaki ekran notlarının bir kısmı eski tarihli; çelişkide devir günlüğü geçerli.

**Kural motoru (iş 2 bitti):**

- EK-1'in kuralla karar verilen 18 maddesi (1–8, 11–18, 21, 26) ve okunduysa md. 25 kodlandı.
  Model maddeleri (0, 9, 10, 19, 20, 22) denetçi arayüzünü bekliyor (iş 7).
- Tam 20 iş günü, cumartesi, tatiller, takvim penceresi, md. 21 teslim süresi (10 gün, KARARLAR 45) ve
  pazartesi başlangıcı (yalnızca ön kontrolde uyarı) var.
- Tarih ayarlayıcı (iş 3 bitti) `bitisTarihiBul` başvuru formu ve asistanda kullanılıyor.
- Arayüz henüz `ek1KuralDenetimi`'ni kullanmıyor; başvuru formu yalnızca `basvuruOnKontrol` çağırıyor.

**Tasarım (iş 5, tamamlandı):**

- Yapıldı: K tasarım dili (`globals.css` tokenları), ortak bileşenler (`components/ui`: Panel,
  Chip, Buton, Segment, EtiketliGirdi, MaddeCubugu, Avatar, SayfaBasligi = üst çubuk), kabuk
  (240px kenar menüsü, sayaçlar, kullanıcı kartı), giriş sayfası. Tema seçici kaldırıldı.
  Dar ekranda (lg altı) kenar menüsü üst çubuktaki düğmeyle açılan çekmecedir (iş 17).
- Geçiş: eski renk adları (`zemin`, `yuzey`, `vurgu-*`…) `globals.css`'te K renklerine bağlı;
  ekranlar taşındıkça kaldırılacak.
- Ekranlar: öğrenci ana sayfası bitti (hero, rakam sayacı, süreç listesi, asistan kartı).
  Asistan sohbeti ortak parçalara ayrıldı (`components/asistan/sohbet.tsx`); sağ alttaki pencere
  ana sayfa dışındaki öğrenci sayfalarında.
- Başvuru ekranı bitti: "formu sistem doldursun" akışı (bitiş tarihini `bitisTarihiBul` hesaplar,
  cumartesi ve ücret segmentleri), "kendi formumu yükleyeceğim" yolu, halka gösterge ve canlı ön
  kontrol. Öğrenci önceden doldurulmuş EK-1 PDF'ini taslağı kaydetmeden indirebilir (iş 13).
- Komisyon inceleme ekranı bitti (3 panel): kuyruk (Tümü / Firmaya göre / Sorunlu, "ilk kez", v2,
  madde çubuğu), EK-1 görünümü (okunan değerlerden; kenarda madde işaretleri, değişen alanlar
  kartı, Sorunlu/Tümü ve yakınlaştırma), karar paneli (soru kartı, aynı firma karşılaştırması,
  Sayılır / Sayılmaz / Öğrenciye sor, hazır gerekçe, J/K, 1/2/3, Ctrl/⌘+Enter). Listeler:
  `/komisyon`, `/komisyon/duzeltme`, `/komisyon/staj-sonu`; mantık `lib/domain/kuyruk.ts`.
  - Sahte veriye b-1048 (v2, md. 9 belirsiz) ve b-1049 (ilk kez gelen firma, md. 16 boş) eklendi;
    `Basvuru.ek1` artık EK-1 okumasını taşır, denetim ve görünüm aynı okumadan beslenir.
  - **"Hazır" grubu şimdilik boş:** 2027 güz yarıyılı başlangıcı yayımlanmadığı için bütün 2027
    formlarında md. 26 belirsiz. Toplu onay yalnızca birim testiyle denendi. Takvim yayımlanınca
    `akademik-takvim.ts`'e girilmeli. md. 26'yı bu durumda doğru saymak kullanıcı kararıdır.
  - "Geçmiş: benzer N durumda Sayılır dedin" satırı yok; karar geçmişi veritabanıyla gelecek.
  - Firma grubundaki bağlantı firma detayını açar. Firma detayından başlatılan sıra, o firmanın
    bu dönem inceleme bekleyen başvurularıyla sınırlıdır; J/K ve sıradaki başvuru bu sırayı izler.
- Sigorta ekranı bitti: gönderilecek liste (onay kutuları, `sigorta_<gün>.xlsx` adı), kaydırarak
  gönder (`components/ui/etkilesim.tsx`: `KaydirarakOnayla`, `Toast`), dönem sayıları, haftalık/aylık
  yığılmış karar grafiği ve son gönderimler. Hesaplar `lib/domain/istatistik.ts`'te, testli.
  - Grafikte "ret" yok: alan modelinde ret durumu yok; onay ve düzeltme gösteriliyor.
  - Listede olmayan eski 2027 kararları sentetik (`eskiKararlar`, sigorta geçmişindeki 43 öğrenciyle
    tutarlı). Veritabanı gelince gerçek işlem kayıtları kullanılacak.
  - Excel üretilip Mailpit'e gönderiliyor (iş 9); öğrencilere bildirim ve e-posta gidiyor (iş 21).
- Sorular ekranı bitti: sekmeler Aktarılan / Kontrol / Arşiv; benzer sorular grup olarak, aktarılma
  nedeniyle (kaynak bulunamadı, yetersiz, çelişkili). Sağda öğrenci soruları, NEDEN kutusu (asistanın
  baktığı kaynaklar), komisyon yanıtı, "Asistana taslak yazdır", iki anahtar (hepsine gönder, arşive
  ekle), "Öğrenci böyle görecek" önizlemesi ve ⌘↵. Kontrol sekmesinde otomatik yanıt "Doğru" ya da
  "Düzelt" ile arşive girer (Yetkili inceledi / Yetkili düzeltti).
  - Veri modeli: `BekleyenSoru` yerine `SoruGrubu` (`types.ts`); kurallar `lib/domain/sorular.ts`, testli.
    Sekme veriden türetilir, ayrı durum alanı yok. Ortak `Anahtar` bileşeni `etkilesim.tsx`'te.
  - Demo arşivindeki eski örnekler korunuyor. Yeni aktarımlarda benzer açık sorular gruplanıyor.
    "Bakılan" kaynaklar ve komisyonun kullanabildiği alıntı taslağı doğrulanmış metinden geliyor.
  - Hepsine gönder kapalıysa yanıt yalnızca ilk soran öğrenciye gider (benim kararım, değiştirilebilir).
  - Yanıtlar ve menü sayacı veritabanından gelir (iş 20b); yanıt soran öğrencilere bildirim ve e-posta olur.
- Öğrenci asistan sayfası bitti (`/ogrenci/asistan`, menüde "Asistan"): geniş sohbet, tarih ayarlayıcı
  ve Sorularım. Sağ alttaki küçük pencere bu sayfada gizli.
  - **Hesap yanıtı:** "9 Ağustos'ta başlarsam ne zaman biter?" gibi sorular `bitisTarihiBul` ile
    yanıtlanır. Yanıtta takvim şeridi, "20 iş günü", düşülen tatil (−1 · 30 Ağu Pzt · Zafer Bayramı),
    HESAP etiketi ve son yükleme günü var. Güz takvimi yayımlanmadığı için sarı not çıkar.
  - Yanıtlayıcı (`lib/asistan/yanitlayici.ts`, testli): Türkçe tarih okuma ("9 Ağustos",
    09.08.2027), cumartesi niyeti, kişisel sorular (başvurudaki başlangıçtan son yükleme günü,
    cumartesi farkı). Kaynak rozetleri artık KAYNAKLAR.md'deki gerçek belgeler; eski "(örnek)"
    maddeler ve otomatik yanıtlardaki yanlış "Komisyon onaylı" işareti kaldırıldı.
  - Tarih ayarlayıcı son hesap sorusunu gösterir; o yazın tatilleri "düşüldü / aralık dışı".
    "Bu tarihleri başvuruma aktar" `/ogrenci/basvuru?baslangic=…&cumartesi=E|H` ile formu doldurur
    (başvuru sayfası artık kısmi ön işleme, ◐).
  - Sorularım ve komisyon kuyruğu veritabanındaki gruplardan beslenir (iş 20b). Komisyon yanıtı
    öğrenciye yansır. Arşive alınan yanıt aynı soru tekrar sorulduğunda kullanılır.
  - Son yükleme yanıtı 10 günü esas alır (KARARLAR 45); formda 20 gün yazdığı notta söylenir.
- Firma sayfaları bitti (`/komisyon/firmalar`, `/komisyon/firmalar/[id]`): dönem, şehir, tutarsızlık,
  sıralama ve arama filtreleri; firma özeti, staj zaman çizelgesi, durum tablosu, önceki yıllar ve
  EK-1 md. 5–10, 15–19 karşılaştırması. Aynı alanlar birlikte, farklı değerler form bazında gösterilir.
  - Aynı şehirdeki kayıtlı firma adları biçim farklarından arındırılır. Yazım farkıyla birleştirmek
    için ortak telefon veya e-posta ve tek bir eşleşme adayı gerekir.
  - Firma notları ve alan onayları veritabanında (iş 10; veritabanısız demoda tarayıcıda). Farklı değerlerden hangisinin onaylanacağı
    komisyon tarafından seçilir. İncelemede eşleşen belirsiz alanlar yeniden sorulmaz. Eksik alanlar,
    açık kural ihlalleri ve kaşe her formda ayrıca incelenir.
- Öğrenci staj defteri ekranı bitti (`/ogrenci/defter`): staj aşamasına göre durum, firma ve tarih
  özeti, defter ve sicil fişi durumları, varsa son sürüm ve komisyon notu, hazırlık listesi ve bölüm
  duyurusu bağlantısı. Öğrenci ana sayfasındaki süreç satırı bu ekrana bağlandı. Öğrenci uygun aşamada
  defter PDF'ini yükleyebilir; "Staja başladım" ve "Defteri komisyona teslim et" düğmeleri burada (iş 19). Komisyonun sayfa bazında ayrıntılı staj sonu incelemesi sonraki fazda.
- Komisyon ayarları K tasarımına geçti (`/komisyon/ayarlar`): bölüm kuralları, büro demo adresi,
  kabul edilen EK-1 sürümleri, yıl seçimli yaz stajı penceresi ve adlarıyla tatiller. Güz tarihinin
  eksikliği ile takvim günü ve tam gün tatil varsayımları ekranda gösterilir. Prototip ayarları
  yapılandırmadan salt okunur gelir; paylaşılan ayar düzenleme sonraki fazda.
- Danışman ekranı K tasarımına geçti (`/danisman`): komisyonun tamamladığı stajlar bekleyen ve
  işaretlenen listelerinde gösterilir. Danışman notu OBS'ye girdikten sonra satırı işaretleyebilir
  ve işareti geri alabilir. İşaretler veritabanında (`Basvuru.notGirildi`, iş 20c). OBS bağlantısı ve danışman kapsamı için
  kurum kararı bekleniyor.
- OpenAI yanıtlayıcısı ve alıntı doğrulaması tamamlandı (iş 6). `/api/asistan` öğrenci profili
  göndermeden yalnızca soru ve kaynak parçalarını sunucu tarafında işler. Modelin seçtiği alıntılar
  ilgili kaynak parçasında boşluk ve Unicode normalizasyonu dışında birebir aranır. Geçersiz
  alıntıda yanıt gösterilmez. Kural yanıtlarında modelin serbest metni kullanılmaz.
- Canlı OpenAI çağrısı için yerel çalıştırmada `OPENAI_API_KEY` gerekir. Anahtarsız demo,
  deterministik hesaplar ve sınırlı kaynak alıntılarıyla çalışır. Tarayıcılar arası komisyon kuyruğu
  ve kurum erişimi veritabanı ve yetki aşamasında ele alınacak.
- `DEMO_BUGUN` (19.12.2026) yalnızca veritabanı yokken kullanılır; veritabanıyla gerçek gün (`raporGunu`).

**Kalan uyumsuzluklar:**

- Komisyon inceleme ekranı EK-1'in 25 maddesini (md-0 … md-26) gösteriyor; model maddeleri
  sahte verideki sabit değerler.
- Sentetik EK-1'ler şimdilik yalnızca veri (okunan alan değerleri). Model denetimi (iş 7) için
  görsel/PDF örnek belge gerekecek; makinede LibreOffice ya da python-docx yok.
- Ramazan Bayramı 2027 tarihleri (8–11 Mart) doğrulanmadı; yaz stajını etkilemez.

**Depo:** Bütün işler 20.12.2026'da GitHub'a push edildi (main).

## Sıradaki işler (sırayla)

1. [x] **Depo:** Tüm proje GitHub'a push edildi (19.12.2026).
2. [x] **Kurallar:** (19.12.2026, bkz. devir günlüğü) `docs/denetim_kurallari.html` maddelerini `src/lib/domain/` altında kodla.
   - Belgedeki doğru ve yanlış örnekleri test yap.
   - Kapsam: tam 20 iş günü, cumartesi, tatiller, takvim penceresi, pazartesi başlangıcı, md. 21
     teslim süresi, TC kimlik, öğrenci no, telefon ve e-posta biçimleri, form sürümü.
3. [x] **Tarih ayarlayıcı:** (19.12.2026, `tarih-ayarlayici.ts`) Başlangıç tarihi ve cumartesi seçeneğinden tam 20 iş günlük bitiş
   tarihini bulan fonksiyon. Atlanan tatilleri de döndürür. Testlerle yazılır.
4. [x] **Sentetik veri:** (19.12.2026, `mock-data.ts`, `ornek-ek1.ts`) Bilgisayar Müh. ve EK-1'e taşı. Bilerek hatalı birkaç örnek EK-1 hazırla.
5. [x] **Tasarım:** `docs/UYGULAMA_PLANI.md` dosyasındaki prototip ekranları K tasarımına geçti.
   Tema seçici kaldırıldı. Komisyonun ayrıntılı staj sonu incelemesi sonraki fazda.
6. [x] **Asistan:** Kaynaklı OpenAI yanıtlayıcısı, yerel tarih hesapları, alıntı doğrulaması
   ve tarayıcı içi komisyon aktarımı eklendi. Canlı anahtarla kaynaklı soru seti ölçümü bekliyor.
7. [x] **Denetçi:** EK-1 denetimi için sahte ve OpenAI uygulamaları (tek arayüz). Ekran:
   `/komisyon/ek1-denetim`. Canlı anahtarla 3 sentetik PDF üzerinde ölçüm bekliyor.
8. [x] Veritabanı, giriş, dosya yükleme, Excel ve e-posta. Alt adımlar:
   - [x] **8a Veritabanı:** (20.12.2026) Prisma 7.10.1 + yerel PostgreSQL, şema, ilk geçiş, veri
     deposu arayüzü (sahte + Prisma), seed. Ekranlar henüz depoya geçmedi (8b ile birlikte).
   - [x] **8b Giriş:** (20.12.2026) Demo hesaplar + imzalı oturum çerezi, `src/proxy.ts` ile rol
     denetimi, API'lerde rol denetimi. Ekranlar `src/lib/veri/okuma.ts` üzerinden veri deposundan
     okuyor; öğrenci ekranları oturumdaki öğrencinin başvurusunu gösteriyor.
   - [x] **8c Dosya yükleme** ve PDF görüntüleyici. Öğrenci yüklemeleri sürümlü, komisyon
     önizlemesi ve sürüm seçimi yetki denetimli.
   - [x] **8d Excel** (exceljs) ve **e-posta** (geliştirmede yalnızca Mailpit). (20.12.2026)
     Sigorta ekranı seçili onaylı öğrencilerin Excel'ini büroya e-postayla gönderiyor; gönderim,
     işlem kaydı ve öğrenci bildirimi veritabanına yazılıyor. Excel göndermeden önce indirilebilir.
9. [x] **Komisyon kararları** (20.12.2026, kullanıcı seçti): inceleme ekranındaki onay,
   düzeltme isteği ve madde kararları (sayılır / sayılmaz / öğrenciye sor) veritabanına yazılıyor.
10. [x] **Firma notları ve onayları veritabanında** (20.12.2026, kullanıcı seçti; karar 18'in
    tamamlanması): `FirmaNotu`, `FirmaOnayi` tabloları; karar kaydı firma onayını sunucuda denetler.
11. [x] **Öğrencinin "Komisyona gönder" düğmesi gerçek akışta** (20.12.2026, kullanıcı seçti).
12. [x] **Yeni başvuru ve taslak kaydı** (20.12.2026, kullanıcı seçti).
13. [x] **Önceden doldurulmuş EK-1 PDF'i** (20.12.2026, kullanıcı seçti).
14. [x] **İmzalı EK-1 taramasında sistem alanlarının karşılaştırılması** (20.12.2026).
15. [x] **Hiç başvurusu olmayan öğrenci ekranı** (20.12.2026, kullanıcı seçti).
16. [x] **Canlı OpenAI ölçümleri** (20.12.2026, kullanıcı seçti). 50 soru ve üç
   sentetik EK-1, `gpt-6-luna` ile ölçüldü. [Ölçüm sonuçları](OPENAI_OLCUMU.md).
17. [x] **Mobilde kenar menüsü ve çıkış düğmesi** (20.12.2026, kullanıcı seçti).
18. [x] **Baştan sona deneme** (20.12.2026, kullanıcı istedi). Bulgular devir günlüğünde.
19. [x] **Akışı tamamlama** (20.12.2026): öğrencinin "Staja başladım" ve "Defteri komisyona teslim
   et" adımları, düzeltme gerekçesinin başvuru ve ana sayfada gösterilmesi. Ayrıntı devir günlüğünde.
20. [x] **Bildirimler ve tarayıcıda kalan verilerin taşınması** (20.12.2026): zil gerçek
   bildirimleri gösteriyor; asistan soruları, komisyon yanıtları ve danışman işaretleri
   veritabanında. Ayrıntı devir günlüğünde.
21. [x] **Öğrenciye bildirim e-postası** (20.12.2026, kullanıcı kararı; KARARLAR 24).
22. [x] **Komisyon bildirimleri** (20.12.2026, karar 25). Başvuru, defter teslimi ve komisyona
   aktarılan sorular ilgili bölümün komisyon üyelerine uygulama içinde bildirilir.
23. [x] **Mobil uyumluluk ve PWA** (20.12.2026, karar 26). Sigorta listesi, başvuru formu,
   uygulama manifesti ve ikonlar tamamlandı.
24. [x] **Öğrenci sohbet geçmişi** (21.12.2026, karar 27). Sabit konuşmalar kaldırıldı.
   Ana sayfa, küçük pencere ve asistan sayfası aynı geçmişi kullanıyor.
25. [x] **İstatistik ve sayaç düzeltmeleri** (21.12.2026, karar 28). Sigorta, soru özeti,
   öğrenci staj sayacı, adım sayıları ve komisyon belge kontrolleri güncellendi.
26. [x] **EK-1 iki satırlı iletişim alanı** (21.12.2026, karar 29). Yerel OCR e-posta ve
   telefonu ayrı okur, sonuç yine tek iletişim alanı olarak gösterilir.
27. [x] **Öğrenci arayüzü düzenlemesi** (21.12.2026, kullanıcı isteği; Claude):
   - [x] 27a Ana sayfa: kompakt durum kutusu, sayaç yerine "sıradaki tarih", boydan boya
     asistan ve "Sorularım" düğmesi, tek ızgaralı hizalama.
   - [x] 27b Başvuru formu yeni tasarım; EK-1, EK-3 ve Ek 2 aynı bilgilerden doldurulup
     indirilir ya da dosya olarak paylaşılır (Web Share API, yoksa indirme).
   - [x] 27c Yerleşim ve marka: asistan sağ sütunda boydan boya, süreç solda; staj tarihi
     kenar menüsünün altında; yeni kenar menüsü, logo ve asistan işareti; aşama çizgisinde
     Sigorta yok, Not girilince yeşil.
28. [x] **Ana sayfadan işe geçiş** (22.12.2026, kullanıcı seçti; Claude): "Düzeltmeye başla"
   düğmesi, tıklanan belge satırları, "Belgeler için son gün" (karar 34).
29. [x] **Belgeler için son gün hatırlatması** (22.12.2026, kullanıcı seçti; Claude): 14, 7 ve 1 gün
   kala bildirim ve e-posta (karar 35).
30. [x] **Öğrenciye başvuru geçmişi** (22.12.2026, kullanıcı seçti; Claude): ana sayfada olay
   listesi; komisyon notunun tamamı geçmişte (karar 36).
31. [x] **Takvimime ekle** (22.12.2026, kullanıcı seçti; Claude): menüdeki tarih kartından .ics.
32. [x] **Staj günlüğü** (22.12.2026, kullanıcı seçti; Claude): defter sayfasında her iş günü için
   not, metin dosyası olarak indirme. KARARLAR 37.
33. [x] **Günlükten staj defteri** (22.12.2026, kullanıcı seçti; Claude): bölümün Word şablonu
   doldurulur, her iş günü bir sayfa. Kurala uygun yol (kullanıcı kararı): yazdır, imzalat,
   tara, yükle, teslim et. Vlog bölümü yapılmayacak (kullanıcı kararı).
34. [x] **Günlüğe fotoğraf** (22.12.2026, kullanıcı seçti; Claude): telefonda küçültülür, konum
   bilgisi silinir, gün başına en fazla 5, yalnızca öğrenci görür; defterde o günün sayfasına girer.
35. [x] **Tarayıp yükleme ve teslim denemesi** (22.12.2026, kullanıcı seçti; Claude): telefondan
   yükleme → teslim → komisyon düzeltme → yeni sürüm → onay döngüsü denendi, metinler düzeltildi.
36. [x] **Fotoğraftan PDF** (22.12.2026, kullanıcı seçti; Claude): defter yüklemesinde sayfa
   fotoğrafları seçilir, sıralanır, telefonda tek PDF yapılıp yüklenir.
37. [x] **Komisyon menüsü** (22.12.2026, kullanıcı seçti; Claude): başvuru ayrıntısı bulunduğu
   listenin adresinde açılır, menü doğru listeyi gösterir.
38. [x] **Mobilde uygulama hissi** (22.12.2026, kullanıcı "önerin neyse" dedi; Claude): telefonda
   altta yüzen cam çubuk (mevcut renkler, mor yok), menü düğmesi çubukta, güvenli alan boşlukları,
   büyük başlık; yüzen asistan düğmesi telefonda çubuktaki Asistan sekmesine bırakıldı.
39. [x] **Danışman kapsamı** (22.12.2026, kullanıcı "önerini yapalım" dedi; Claude önerdi): danışman
   yalnızca danışmanı olduğu öğrencilerin tamamlanan stajlarını görür ve yalnızca onları işaretler.
   Geri almak kolay: `danisman/page.tsx` süzgeci ve `not-girisi.ts` denetimi.
51. [x] **Gerçek giriş, hesaplar ve Kullanıcılar** (29.12.2026, kullanıcı istedi; kararlar 38 ve 39).
52. [x] **Baştan sona deneme** (29.12.2026, kullanıcı istedi; Claude): yeni açılan öğrenci, komisyon ve
    danışman hesaplarıyla bütün süreç denendi; çıkan eksikler kapatıldı.
53. [x] **Gerçek gün ve dönem** (29.12.2026, kullanıcı "sıradaki işe geç" dedi; Claude seçti).
54. [x] **Paket uyarıları** (29.12.2026, kullanıcı onayladı; Claude).
55. [x] **Örnek veri olmadan kurulum** (29.12.2026, kullanıcı "sıradaki işe geç" dedi; Claude seçti).
56. [x] **Yedekleme ve geri yükleme** (29.12.2026, kullanıcı onayladı; Claude).
57. [x] **Taslaktan nota tam akış denemesi ve iki düzeltme** (29.12.2026, kullanıcı onayladı; Claude).
58. [x] **Contabo kurulumu, sunum hali** (30.12.2026, kullanıcı onayladı; Claude): site internette açık.
    Kalan: gerçek telefonda deneme (kullanıcı), e-posta sunucusu. Otomatik yedek kurulmadı: kullanıcı istemedi.
59. [x] **Hocanın soru-cevapları ve daha anlayan asistan** (30.12.2026, kullanıcı onayladı; Claude; kararlar 45 ve 46).
40. [ ] **Sıradaki iş:** kullanıcıyla seçilecek. Adaylar:
   - **Mobil devamı:** site yayında (iş 58); gerçek bir telefonda, ana ekrana eklenmiş halde deneme.
   - **E-posta sunucusu:** gerçek gönderim için hesap ve küçük kod değişikliği (hesap kullanıcının kararı).
41. [x] **Üst çubuk araması** (27.12.2026, kullanıcı onayladı; Claude): komisyon öğrenci, firma ve
   sayfa arar; öğrenci sayfa arar ya da asistana sorar.
42. [x] **Asistan Türkçe harfsiz yazılan soruları anlar** (27.12.2026, kullanıcı onayladı; Claude).
43. [x] **Asistan sağ sütunda, telefonda düğmeyle açılır; menü tekrarı kalktı** (27.12.2026, kullanıcı
   istedi; Claude).
44. [x] **Kırmızı marka çizgisi, grafit koyu tema (deneme), asistan renkleri** (27.12.2026, kullanıcı
   istedi; Claude).
45. [x] **EK-1, EK-3 ve Ek 2 koyu temada beyaz kâğıt gibi** (28.12.2026, kullanıcı istedi; Claude).
46. [x] **"Hepsini onayla" gerçekten kaydediyor** (29.12.2026, kullanıcı onayladı; Claude).
47. [x] **Pencereler ve form adımları koyu temada gözden geçirildi** (29.12.2026, kullanıcı onayladı; Claude).
48. [x] **Koyu temada kalan dört ekran kontrol edildi, taşan fotoğraf düzeltildi** (29.12.2026, kullanıcı istedi; Claude).
49. [x] **Komisyon belge paneli dar bilgisayar ekranına sığıyor** (29.12.2026, kullanıcı onayladı; Claude).
50. [x] **Asistan kartı dönüp sorulmuş soruları gösteriyor** (29.12.2026, kullanıcı istedi; Claude).

## Açık sorular

- **Danışmansız öğrenci** (22.12.2026, iş 39): `danismanId` boş olan öğrencinin tamamlanan stajı
  hiçbir danışmanın listesine düşmez. Kurumda danışman ataması nasıl yapılıyor, boş kalabilir mi?

`docs/KARARLAR.md` → "Kuruma sorulacaklar" ve `docs/kaynaklar/KAYNAKLAR.md` → "Kaynaklar arası
çelişkiler". Bunlar cevaplanmadan ilgili kural varsayımla kodlanır ve varsayım işaretlenir.

---

## Devir günlüğü (en yeni en üstte)

### 30.12.2026 · Claude (sunucu güncellendi)

- Kullanıcının onayıyla site `2c18d1b` sürümüne geçti ("Firmaya göre" ve iş 59 dahil). Yedek alınmadı (kullanıcı kararı).
  Şema ve paketler aynıydı. Site geçişte yaklaşık iki dakika kapalı kaldı: uygulama açılışta derleniyor.
- Denendi: giriş sayfası yeni tarihleri gösteriyor, asistan sunucudaki kodla dört soruyu doğru karşılıyor, Caddy'deki
  öteki siteler yanıt veriyor. Öğrenci hesabıyla tarayıcıdan denenmedi (şifreler kullanıcıda).

### 30.12.2026 · Claude (iş 59: hocanın soru-cevapları, daha anlayan asistan)

- **Yeni kaynak:** `docs/kaynaklar/metin/staj-bilgi-sayfasi.txt` (staj.civa.gen.tr/bilgi, birebir alıntı). Öteki
  belgelerle çelişince bu geçerli (karar 45). O sitenin kendi düğmelerini anlatan cümleler alınmadı.
- **Değişen kurallar:** başvuru 10 gün önce, 2027 son günü 16 Temmuz, arife ve 28 Ekim iş günü, teslim 30 gün.
  EK-2 kuralı aynı; hocaya sorulacak.
- **Asistan (ücretsiz, model yok):** `sik-sorular.ts` 76 konu tanıyor. Her kaydın `soru`su kendi kalıbına
  uymalı (testli). Yeni kalıbın yanına, benzeyen ama yanıtlanmaması gereken bir soru da teste eklenir.
  `kesin: true` kayıtlar anahtar olsa da modele sorulmaz. Olumsuz fiil ("teslim etmezsem") ve "… ne olur?" soruları
  bilerek yanıtlanmaz, yakın sorular önerilir. Video zorunlu mu, kaynaklarda açık değil.
- **Ücretli anahtar alınırsa:** `TALIMAT` hâlâ "belgeler çelişirse CELISKI" diyor ve karar 45'i bilmiyor; önce o
  düzeltilmeli. Ölçüm setinin beklentileri yeni kurallara göre güncellendi, canlı ölçüm yapılmadı.
- **En erken başlama:** `yanitlayici.ts` akademik takvim tablosundan hesaplar (2027: 5 Temmuz, son başvuru 25 Haziran).
  2027-28 takvimi çıkınca `YAZ_STAJ_PENCERELERI`ne yeni yıl eklenmeli; eklenene kadar "henüz belli değil" der.
- **Yakın soru önerisi:** yanıt türü `ONERI` (karar 46). "Hiçbiri, komisyona sor" `/api/asistan`a `komisyona: true` yollar.
- **Denendi:** 667 test, eslint, tsc, üretim derlemesi (olumsuz soru düzeltmesi derlemeden sonra, testle). Tarayıcıda soru, öneri, komisyona gönderme, yenileme ve 375 piksel.
  Deneme öğrencisinin (Elif Kaya) yerel sohbetinde ve komisyon listesinde bu deneme soruları duruyor.
- **Veritabanı:** örnek `sg-teslim` taslağı eski 20 günü söylüyordu; yerelde yalnızca o satır düzeltildi. Sunucuda da
  güncelleme sırasında düzeltildi.
- **İpucu:** geliştirme sunucusu 127.0.0.1 adresinde düğmeleri çalıştırmıyor; ikinci hesapla denemek için
  derleyip `next start -p 3211 -H 127.0.0.1` kullanıldı.

### 30.12.2026 · Claude (kuyrukta "Firmaya göre")

- Komisyon kuyruğundaki "Firmaya" düğmesi "Firmaya göre" oldu (kullanıcı onayı); işlevi aynı, başvuruları firmaya göre gruplar.
- Ad iki satıra kaydığı için bu seçicide düğme genişliği yazıya göre (`komisyon/kuyruk.tsx`); ortak `Segment` değişmedi.
- 1702, 1280, 1024 ve 320 piksel genişlikte tek satır, taşma yok. Sunucuya iş 59 ile birlikte gitti.

### 30.12.2026 · Claude (iş 58: Contabo kurulumu)

- **Kullanıcı kararı (44):** kapı şifresi yok, şifresiz deneme girişi kapalı; örnek veriler duruyor.
  `ayarla.sh`, `baslat.sh` ve `compose.yaml` buna göre; deneme girişi açıkken kapı şifresi zorunlu.
- **Sunucuda:** `/opt/staj-takip`, örnek verilerle kuruldu, iki kapsayıcı da `healthy`. Kullanıcının
  onayıyla Caddy'ye eklendi (ayar yenilendi, yeniden başlatılmadı); öteki siteler öncekiyle aynı yanıtı verdi.
- **Sunum hesapları:** H. Güneş (komisyon), Ece Aydın (öğrenci), B. Şahin (danışman) için şifre bağlantısı
  üretildi, şifreleri kullanıcı belirliyor. Bağlantı biterse: `npm run hesap:baglanti` (`docs/YAYIN.md`).
- **Sunucuda denendi:** şifre bağlantısı ve giriş, şifresiz girişin reddi, karardan sonra yeniden başlatmada
  listenin güncel kalması, yedek ve geri yükleme (kayıtlar birebir döndü, 66 saniye).
- **Dikkat:** kodu Windows'tan kopyalarken `git -c core.autocrlf=false archive` kullan; yoksa dosyalar CRLF gider.

### 29.12.2026 · Claude (iş 57: taslaktan nota tam akış denemesi)

- **Deneme:** örnek verisiz kurulan ayrı bir veritabanında (sonra silindi), yayın derlemesiyle ve gerçek
  şifreli girişle, tarayıcıdan. Sunucunun saati Haziran–Ağustos 2027'ye kaydırıldı. İki öğrenci:
  - Ali (bilgisayar): taslak, hazır belgeler, yükleme ve EK-1 okuması (9 alan eşleşti), gönderim, düzeltme,
    v2, onay, büroya e-posta (Mailpit), zamanında başlama, günlük ve fotoğraf, defter, defter düzeltmesi, onay.
  - Şule (telefon boyutu): süresi geçmiş başvuru (açıklama zorunlu), elden iletim, erken başlama,
    üç fotoğraftan PDF ile defter teslimi, onay.
  - Danışman notları işaretledi, geri aldı, yeniden işaretledi; öğrenci "Not girildi"yi gördü.
- **Düzeltilen 1:** sunucu yeniden başlayınca karar verilmiş başvuru listede yeniden bekliyor görünüyordu.
  Next hazır sayfaları diske yazar, "eskidi" bilgisini bellekte tutar. `src/lib/veri/acilis.ts` açılışta
  veri etiketlerini eskitir. Next'in iç modülünü kullanır; yükseltmede `acilis.test.ts` denetler.
- **Düzeltilen 2:** listeden karar verilince onay yazısı başvuruyla birlikte kayboluyordu. Karar artık
  sağ altta kısa bildirimle de gösteriliyor (`komisyon/karar-bildirimi.tsx`).
- **Denenmedi:** gerçek telefon, gerçek e-posta sunucusu, sunucu kurulumu (yeniden başlatma düzeltmesi
  kapsayıcıda da denenmeli: `docs/YAYIN.md` kurulum adım 6). Kişiler arayüzden değil istekle eklendi.

### 29.12.2026 · Claude (iş 56: yedekleme ve geri yükleme)

- `yayin/yedekle.sh`: `pg_dump` ve yüklenen dosyalar tek tar'da, özetleriyle; önce veritabanı sonra
  dosyalar, site açıkken. En yeni 14 düzenli yedek kalır. `yedekler/` git'e ve görüntüye girmez.
- `yayin/geri-yukle.sh`: yedek önce ayrı bir veritabanına açılır, şimdiki durum yedeklenir, sonra adlar
  değiştirilir (`pg_restore --clean` değil: yeni sürümün tabloları ortada kalırdı). Hazır sayfalar eski
  kalmasın diye kapsayıcı baştan kurulur. Kullanım ve cron satırı `docs/YAYIN.md`'de.
- **Denendi (bu bilgisayarda, sonra silinen ayrı bir Compose projesinde, örnek veriyle):** kayıtları ve
  dosyaları bozup geri yükleme (21 tablo ve dosyalar, izinleriyle birebir), geri yüklemeden vazgeçip
  önceki duruma dönme, yanlış onay, bozuk ve yarım yedek, güvenlik yedeği alınamaması, değiştirme
  sırasında kesilip yeniden çalıştırma, eski yedeklerin silinmesi, veritabanı kapalıyken yedek.
- **Denenmedi:** uygulamanın kendi görüntüsüyle ve sunucuda. Denemede uygulama yerine boş bekleyen bir
  kapsayıcı, `postgres:18-bookworm` yerine bilgisayardaki `postgres:18` vardı. Cron satırı da denenmedi.
- Sunucuda gerçek kayıttan önce bir kez yedek alıp geri yükleyerek dene.

### 29.12.2026 · Claude (iş 55: örnek veri olmadan kurulum)

- **Sorun:** yayın kurulumu boş veritabanına her zaman örnek öğrencileri yazıyordu; `DEMO_GIRIS=kapali`
  onları silmiyordu. Hiç başvuru yokken `next build` de duruyordu: `generateStaticParams` boş liste
  dönemez (Cache Components). Komisyonun dört ayrıntı sayfasından kaldırıldı, sayfalar istek anında çiziliyor.
- **Şimdi:** `DEMO_GIRIS=kapali` ile kurulursa yalnızca bölüm, kurallar ve tatiller yazılır
  (`bolumuYaz`); `acik` ise eskisi gibi örnek veri. `yayin/ayarla.sh` üçüncü değer olarak
  `acik|kapali` alır. Sunumdan gerçek kullanıma geçiş `docs/YAYIN.md`'de (veriyi siler, onay ister).
- Boş ekranlarda düzeltilenler: sigorta sayfasında verisiz grafiğin ipucu balonu ve "—gün", boş "Son
  gönderimler"; "Dr. Öğr. Üyesi" unvanlı kişinin baş harfleri unvandan alınıyordu.
- **Denendi:** geçici ayrı bir veritabanında (sonra silindi) kurulum, derleme, ilk komisyon hesabı,
  şifre belirleme, öğrenci ve danışman ekleme, üç rolün menü sayfaları 1366 ve 390 genişlikte. Asıl
  veritabanına yazılmadı.
- **Denenmedi:** Docker görüntüsü ve sunucu; boş sistemde başvurudan nota kadar tam akış.
- Yedekleme eksiği iş 56'da kapatıldı.

### 29.12.2026 · Claude (iş 54: paket uyarıları)
- `npm audit` 7 uyarıdan 0'a indi: `effect` 3.22.6, `mysql2` 3.27.0, `unzipper` 0.12.5, `uuid` 11.1.1
  (`overrides`). exceljs ve Prisma sürümleri aynı. Açıkların hiçbiri kullandığımız yolda değildi.
- Testler geçtiği halde yeni unzipper derlemeyi bozdu; `serverExternalPackages` ile çözüldü. Paket
  güncellemesinden sonra `next build` de çalıştırılmalı.
- `sifre.test.ts` bilgisayar yoğunken 5 saniyeyi aşıp düşüyordu (scrypt bilerek yavaş); süresi 30 saniye.

### 29.12.2026 · Claude (iş 53: gerçek gün ve dönem)
- **Hata:** gönderim ve staj adımı API'leri bugünü sabit `DEMO_BUGUN` (19.12.2026) sayıyordu, form ise
  gerçek günü. Yazın geç gönderimde öğrencinin zorunlu açıklaması kaydedilmez, "Staja başladım" hep
  "erken işaretlendi" diye geçerdi. İkisi de `raporGunu()` kullanıyor; `gonder/route.test.ts` eklendi.
- Sabit `DEMO_DONEM` kalktı: `stajDonemi`, `siradakiDonem` (`basvuru-donemi.ts`), komisyonda
  `guncelDonem` (karar 43). Firmalar, Sigorta, Ayarlar, öğrenci ana sayfası ve form buna bağlı.
- Belge yükleme saati UTC yazılıyordu, geçmişte 3 saat geri görünüyordu; `simdiYerel()` oldu. Eski
  kayıtlar düzeltilmedi.
- `prisma-depo.db.test.ts` artık uygulamada üzerinde işlem yapılmış demo başvurularını atlar.
- **Her yıl elle güncellenecekler:** `akademik-takvim.ts` (güz başlangıcı; 2028 yazı yok),
  `staj-kurallari.ts` içindeki dinî bayramlar (2028 yok), asistanın kaynak takvimi, örnek sorusu ve
  `tarihleriBul` varsayılan yılı (2027).

### 29.12.2026 · Claude (telefonda çıkış satırı)
- Telefondaki "Hesabım" / "Diğer" penceresinde çıkış, ad kartının altında yazılı ayrı bir satır oldu; ad
  kartında "Profili gör" yazıyor (`KullaniciKarti`, `uygulama-kabugu.tsx`). Eski simge profil okunun
  hemen yanındaydı ve yazısızdı. Üç rolde aynı; bilgisayardaki menü değişmedi.

### 29.12.2026 · Claude (yeni logo)
- Logo, belgesini göğsünde tutan kepli öğrenci oldu (karar 42). Sitedeki çizim `src/components/marka.tsx`
  içindeki `Logo`; giriş, menüler, hata ve erişim sayfaları oradan alır.
- Simgeler yenilendi: `favicon.ico` ve `icon.png` kaynağı `docs/logo/simge-kucuk.svg`; `apple-icon.png`,
  `staj-192.png` ve `staj-512.png` kaynağı `docs/logo/simge-kare.svg`. Logo değişirse üçü birlikte değişmeli.
- Asistanın konuşma balonu işareti ayrı bir işarettir, değişmedi.

### 29.12.2026 · Claude (girişte başvuru panosu)
- Kullanıcı "İmzala, gir." yazısını beğenmedi; iki turda altı örnek gösterildi, "Pano" seçildi. Solda
  takvim yaprağı, başvuru tarihleri ve istenen belgeler var (`basvuru-panosu.tsx`). Sağdaki kâğıt, imza
  ve kaşe aynı; düğme "Giriş yap" oldu. Şifre ekranı ve "Merhaba" karşılaması değişmedi.
- Tarih hesabı `src/lib/domain/basvuru-donemi.ts` (testli), günler `YAZ_BASVURU_DONEMI` içinde. Fakülte
  tarihleri değiştirirse yalnızca orası güncellenir; her yılın son günü `sonGunler`e eklenir. Giriş sayfasında `new Date()` öncesi `await io()`
  gerekir; yoksa Next.js ön-render hatası verir.
- Denendi: 360, 390, 960, 1366 ve 1920 genişlik, deneme girişi, yanlış şifre, şifremi unuttum, süresi
  dolmuş bağlantı. 591 test ve üretim derlemesi geçiyor.

### 29.12.2026 · Claude (menü sayaçlarının renkleri)
- Kullanıcı menüdeki Düzeltmede sayısının neden gri olduğunu sordu. Sayı artık turuncu: düzeltme
  durumunun sitedeki rengi. Mavi komisyonun işini, turuncu öğrenciden beklenen düzeltmeyi gösterir
  (`yan-menu.tsx`, `uygulama-kabugu.tsx`). Hem alt çubukta hem kenar menüsünde geçerli.
- Sigorta sayısı da griydi; kullanıcı kararıyla kırmızı (`#e5202e`): onaylanmış ama büroya iletilmemiş
  başvurular. Renkler `yan-menu.tsx` içindeki `SAYAC_RENGI` listesinde.

### 29.12.2026 · Claude (iş 52: baştan sona deneme ve çıkan eksikler)
- Üretim derlemesinde, sıfırdan açılan üç hesapla davetten "Notu girildi"ye kadar bütün süreç geçildi.
  Ayrıca denendi: Excel'den kişi ekleme, şifre kilidi, kapalı hesap, staj günlüğü (not, fotoğraf, Word
  defteri), asistan, komisyon yanıtı, bildirim, arama, yetkisiz erişim. 18 sayfa 390, 768 ve 1366
  genişlikte tarandı: taşma, boş sayfa ya da konsol hatası yok. Veritabanısız kipte 15 sayfa açıldı.
- **Sigorta e-postasız da ilerliyor:** "E-posta yerine kendim ileteceğim" ile komisyon Excel'i indirir,
  büroya kendi iletir ve işaretler (`elden`, `src/lib/sigorta/gonderim.ts`). Posta sunucusu yokken
  süreç artık bu adımda takılmaz.
- **Asistan ücretli model olmadan da sık soruları yanıtlıyor** (`src/lib/asistan/sik-sorular.ts`):
  soru tanınırsa kaynaktaki birebir cümleyi gösterir. Tanınmayan tek bir kelime bile soruyu komisyona
  gönderir; ilk gevşek kalıplar alakasız yanıt verdiği için böyle yapıldı (ters örnekler testte). (İş 59 ile değişti: yakın sorular önerilir, teslim süresi 30 gün.)
- Türkçe "bulunamadı" ve hata sayfaları (`src/components/durum-ekrani.tsx`, `hata-ekrani.tsx`), staj sonu
  incelemesinin defter sekmesiyle açılması, tamamlanan stajın ekranlarda doğru yazılması, soru
  kutusundaki çift odak çerçevesi, numara hatasının açık yazılması.
- Sigorta sayfasının özeti artık en ileri tarihli stajın dönemini gösterir (son eklenen kayıt değil).
  Firmalar sayfasında "bu dönem" hâlâ `DEMO_DONEM` (2027 Yaz) sabitine bağlı; 2028'den önce değişmeli.
- `prisma-depo.db.test.ts` yalnızca demo kayıtlarını karşılaştırır; elle eklenen kayıtlar testi düşürmez.
- **Denenmedi:** gerçek telefon, gerçek posta sunucusu, sunucuya kurulum. OpenAI isteği yapılmadı.
  Deneme kayıtları ve dosyaları silindi (kullanıcı 15, başvuru 11, işlem 73, bildirim 4, dosya 25).

### 29.12.2026 · Claude (iş 51: gerçek giriş, hesaplar ve Kullanıcılar sayfası)
- **Giriş:** masadaki evraklar ekranı (kullanıcı onayladı; sol tarafı sonra değişti, karar 41). E-posta ya da öğrenci numarası ve şifre;
  8 yanlışta 10 dakika bekletir. Yanıt hesabın var olup olmadığını söylemez. Deneme hesapları üç
  sekmede, ötekiler "Öteki hesaplar"da; `DEMO_GIRIS` ile kapanır. Oturumu açık olan `/`'dan paneline
  geçer; girişe zorlanan kişi girince istediği sayfaya döner (`donus`).
- **Şifre bağlantısı:** `SifreBaglantisi` (yalnızca SHA-256 özeti, kişi başına tek, bir kez). Kişinin
  isteği 30 dakika, komisyon daveti 7 gün. Şifre `scrypt`. Şifre değişince ya da hesap kapanınca
  `oturumSurumu` artar, eski oturumlar düşer.
- **Komisyon → Kullanıcılar:** kişi ekleme, Excel/CSV'den toplu ekleme (önce liste, sonra onay),
  danışman atama, düzenleme, bağlantı üretme/kopyalama/e-postalama, hesabı kapatma ve açma.
- **Hesabım** (üç rolde): bilgiler, şifre değiştirme, öğrencide cep telefonu (belgelere basılır).
- **İlk komisyon:** `npm run hesap:baglanti -- e-posta --komisyon "Ad Soyad"`.
- **Güvenlik:** Yayında `OTURUM_SIRRI` yoksa oturum açılmaz (yedek sır depoda duruyordu).
- Geçiş `20261229040000_sifreli_giris` yalnızca alan ve tablo ekler. Kararlar 38 ve 39.

### 29.12.2026 · Claude (iş 50: asistan kartı dönüp sorulmuş soruları gösteriyor)

- "Sorularım" düğmesinin adı "Sorulmuş Sorular" oldu. Basınca asistan sayfasına gitmiyor; kart yerinde dönüyor,
  arkasında sorular, durumları ve yanıtları var. Geri okuyla sohbet kaldığı yerden sürüyor.
- Ana sayfadaki kartta, diğer sayfalardaki pencerede ve telefondaki asistan penceresinde aynı davranış
  (`components/asistan/sorulmus-sorular.tsx`). Asistan sayfasındaki liste aynı parçayı ve aynı adı kullanıyor.
- Sorular artık öğrenci yerleşiminde okunup `useSohbet().sorular` ile dağıtılıyor.
- Dönüş yalnızca çevirme anında çalışan CSS animasyonu; sürekli 3B dönüşüm yazıyı bulanıklaştırıyordu.
  Hareketi azalt ayarında animasyon yok.

### 29.12.2026 · Claude (iş 49: komisyon belge paneli dar bilgisayar ekranında)

- Belge düğmeleri (EK-1, EK-3, Geçmiş, sürüm) artık bölünmüyor; çok belge varsa yalnızca sürüm etiketi alta iner.
- İş 47'deki telefon düzeltmesi 1280 pikselde EK-1'in değer sütununu çok daraltmıştı. `Ek1Belgesi` artık ekrana
  değil kâğıdın genişliğine uyuyor (`@container`): 250 pikselin altında etiket değerin üstüne geçiyor.
- 1280, 1536, 1920 ve 390 pikselde bakıldı; taşma yok.

### 29.12.2026 · Claude (iş 48: koyu temada kalan dört ekran)

- İş 47'de açılmayan ekranlara 1280 ve 390 pikselde bakıldı: hazırlanan belgelerin sonucu, günlükte büyütülen
  fotoğraf, dosya görüntüleyici (EK-1 karşılaştırması, sürüm seçimi, PDF, Excel), danışmanın dolu listesi (dan-2).
- Büyütülen fotoğraf ekrandan taşıyordu (yükseklik sınırı grid içinde işlemiyordu); `100dvh` ile sınırlandı.
- Düzeltme: iş 47'deki açık mavi nokta/çubuk kuralı aslında işlemiyordu, `:is(...)` içindeki daha güçlü seçici
  eziyordu. Kural ayrıldı, renk tarayıcıda ölçüldü.
- Görüntüleyici için eklenen geçici başvuru (`b-gecici-dosya`) ve dosyası silindi. Belge hazırlama ve not işareti
  yanıtları yalnızca tarayıcıda taklit edildi, kayıt açılmadı.

### 29.12.2026 · Claude (iş 47: pencereler ve form adımları koyu temada)

- Bakılanlar: arama, bildirim, asistan, telefondaki Hesabım/Diğer pencereleri; başvuru formu (yeni ve düzeltme),
  günlük; komisyonda karar ve gerekçe kutusu, geçmiş, firma ve not, sorular, sigorta; danışman (listesi boştu).
- Düzeltilenler: arama açıkken arka plan daha koyu; "bekliyor" işareti ve belge simgesi tema renginde; içi boş
  mavi nokta ve çubuklar (`.bg-signal:empty`) açık mavi; telefondaki alt çubuk koyuda daha az saydam (beyaz kâğıdın
  üstünde yazısı soluyordu); telefonda EK-1 satırları kâğıttan taşmıyor; kâğıttaki etiketler biraz daha koyu.
- Bakılmayanlar: hazırlanan belgelerin sonuç ekranı, günlükte büyütülen fotoğraf, yüklenen dosyanın görüntüleyicisi
  (veri yazmamak için açılmadı). Bunlarda sabit açık renk yok, kod üzerinden bakıldı.
- Denetimler: eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 29.12.2026 · Claude (iş 46: "Hepsini onayla" gerçekten kaydediyor)

- **Sorun:** kuyruktaki "Hepsini onayla" yalnızca ekranda "Onaylandı" yazıyordu, veritabanına bir şey gitmiyordu.
- **Çözüm:** `src/lib/komisyon/toplu-onay.ts` hazır başvuruları tek tek onayın kapısından
  (`/api/basvurular/[id]/karar`) sırayla geçirir; kural denetimi, işlem kaydı ve bildirim aynıdır. Biri
  kaydedilemezse kalanlar sürer, nedeni öğrencinin adıyla kuyrukta yazar.
- Öğrencide düzeltmede bekleyen başvurular toplu onaya girmez. İnceleme ekranı, açıkken toplu onaylanan
  başvuru için yeniden karar vermeye izin vermez.
- Tarayıcıda üç geçici başvuruyla denendi (ikisi onaylandı, bilerek bozulan üçüncüsü reddedildi); kayıtlar silindi.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 28.12.2026 · Claude (iş 45: EK-1 formu koyu temada beyaz kâğıt)

- Kullanıcı istedi: komisyonun gördüğü EK-1 formu grafit temada beyaz kalır (inceleme ve EK-1 denetimi ekranı).
- `globals.css`'teki `.kagit` sınıfı açık tema renklerini kendi içinde geri verir; başka bir belge de kâğıt gibi
  kalacaksa sarmalayıcısına `kagit bg-card` yazmak yeter. EK-3 ve Ek 2 görünümü de kullanıcı onayıyla beyaz (aynı gün).
- Denetimler: eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build; tarayıcıda iki ekran.

### 27.12.2026 · Claude (iş 44: marka çizgisi, grafit tema, asistan renkleri)

- **Kırmızı marka çizgisi** (kullanıcının verdiği şekil, renk ve hız; değiştirme): `layout.tsx` içinde
  `.brand-line`, stili `globals.css`'te. Sayfanın arkasında sabittir. Görünmesi için tam genişlikteki
  sarmalayıcılara zemin verilmez; sayfa zemini yalnızca `body`'dedir, `html`'ye zemin verme.
- **Grafit koyu tema** (kullanıcı denemek istedi, kalıcı olup olmayacağı kesinleşmedi): `layout.tsx`'teki
  `data-tema="grafit"` kaldırılınca açık tema döner. Renkler `globals.css` sonundaki blokta. Mavi iki işe
  bölünür: yazıda açık mavi, beyaz yazılı dolguda (`bg-signal`) koyu mavi.
- **Asistan:** gönder düğmesi marka mavisi, öğrencinin mesaj balonu çelik mavisi (`--mesaj`, kullanıcı seçti).
- **Bilinen:** masaüstünde defter sayfasındaki "Staj sürecine dön" yazısının üstünden çizgi geçiyor.
  Komisyondaki EK-1 formu iş 45 ile beyaz kâğıda döndü.
- Tarayıcıda üç rolün ana sayfaları ve menü sayfaları denendi, yazı karşıtlığı ölçüldü. Açılır pencereler
  ve form doldurma adımları grafitte tek tek denenmedi.
- Denetimler: eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 27.12.2026 · Claude (iş 43: asistan sütunu ve telefon menüsü)

- Kullanıcı istedi. **Geniş ekran:** ana sayfada asistan sağda dar, yapışkan sütun. Sütun önceden
  yalnızca 1280 px üstünde çıkıyordu, artık 1024 px'ten (menünün göründüğü her genişlikte) var.
- **Telefon, asistan:** ana sayfadaki kart kalktı; alt çubuktaki "Asistan" düğmesi bulunulan sayfanın
  üstünde pencere açar, aynı düğme, ✕, Esc ya da dışına dokunmak kapatır. `/ogrenci/asistan` sayfası
  "Sorularım" ve üst çubuk aramasıyla açılmaya devam eder.
- **Telefon, menü:** soldan açılan çekmece kalktı. Alt çubukta duran sayfa ikinci kez gösterilmez:
  öğrenci ve danışmanda son düğme "Hesabım" (staj tarihi, hesap, çıkış), komisyonda "Diğer"
  (Sigorta, Firmalar, Ayarlar, hesap). Kural `yan-menu.tsx` içindeki `alt` alanından gelir.
- Takvim kartı dar sütunda taşmıyor.
- Tarayıcıda denendi: 1118 px ve 390 px, üç rol. Asistana soru gönderilmedi. Gerçek telefonda klavye
  açıkken pencerenin duruşu denenmedi.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 27.12.2026 · Claude (iş 42: Türkçe harfsiz sorular)

- Kullanıcı onayladı. Asistan "son yukleme gunum ne?" ya da "SON YÜKLEME GÜNÜM" gibi yazımları da
  tanıyor. Eşleştirme `domain/metin.ts` içindeki `aramaMetni` ile yapılır; `lib/asistan` içindeki
  soru kalıpları bu yüzden Türkçe harfsiz yazılır, yeni kalıp eklerken de öyle yaz.
- Ay adları, cumartesi, komisyonun arşivdeki yanıtları ve benzer soru gruplaması da kapsamda.
- Kaynak araması (model yolu) yalnızca hiç Türkçe harf içermeyen soruda harfsiz yapılır; düzgün
  yazılan soruda seçilen kaynaklar eskisiyle aynı (örnek sorularla karşılaştırıldı).
- "harç" kalıbı "harcama" ve "harcırah" sorularını kapsam dışı saymaz.
- Kelime yanlışları ("yüklme") hâlâ tanınmaz, komisyona gider. OpenAI'ye istek gönderilmedi.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.
  Tarayıcıda denenmedi; yanıtlar testlerle doğrulandı.

### 27.12.2026 · Claude (iş 41: üst çubuk araması)

- Kullanıcı onayladı. Yalnızca görüntü olan "Ara ya da sor" kutusu çalışıyor: Ctrl+K (Mac'te ⌘K)
  ya da tıklama; telefonda zilin yanında büyüteç düğmesi. `components/arama/`, `domain/arama.ts`.
- **Komisyon:** öğrenci (ad, numara), firma ve sayfa. Kayıtlar `/api/arama`'dan bir kez gelir, süzme
  tarayıcıda: aranan adlar adrese ve sunucu günlüğüne düşmez. Taslaklar görünmez.
- **Öğrenci:** sayfa arar ya da "Asistana sor" satırıyla sorar. Yazarken istek gitmez.
- **Danışman:** tek sayfası olduğu için kutu yok. Firmalar sayfasında o sayfanın kendi araması kalır.
- Geliştirme modundaki kırmızı `Date.now()` uyarısı giderildi (`oturumuOku` içinde `io()`).
- **Bulundu:** asistan Türkçe harfsiz yazılan soruyu ("son yukleme gunum ne?") tanımıyor, komisyona
  aktarıyor. Telefonda sık olur; kullanıcıya soruldu.
- Denendi: komisyon ve öğrenci, masaüstü ve 390 px. Deneme kayıtları silindi (11/73/4).
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 26.12.2026 · Claude (teslim öncesi toparlama)

- **Kullanıcı kararı:** yayına alma (40b) teslime yakın yapılacak; şimdi projenin son hali
  hazırlanıyor. Yayın dosyaları hazır bekliyor (`docs/YAYIN.md`).
- README güncel hale getirildi. Sorular ekranındaki çalışmayan "Kaynağa madde ekle" düğmesi ve
  kullanılmayan şablon SVG'leri kaldırıldı.
- **Bulundu, kullanıcıya soruldu:** masaüstünde üst çubuktaki "Ara ya da sor ⌘K" kutusu
  (`SayfaBasligi`, `components/ui/index.tsx`) yalnızca görüntü; tıklanınca bir şey yapmıyor.
- Teslimden önce: yayın, gerçek telefonda deneme, Ece'nin deneme stajının akıbeti (kullanıcı kararı).

### 26.12.2026 · Claude (iş 40a: erişim şifresi ve yayın dosyaları)

- **Yapılanlar:** ayrıntı ve komutlar `docs/YAYIN.md`'de. `SITE_SIFRESI` tanımlıysa bütün site
  `/erisim` ekranının arkasında (`src/proxy.ts` rol kapısından önce buna bakar; artık her yolda
  çalışır). `Dockerfile`, `compose.yaml`, `yayin/` (açılış, gizli değer üretme, Caddy ağı),
  `prisma/ilk-kurulum.ts` (yalnızca boş veritabanına demo verisi yazar).
- `proxyClientMaxBodySize` 16 MB: proxy her yolda çalışınca Next gövdeyi varsayılan 10 MB'ta
  sessizce kesiyor; en büyük yükleme 15 MB. Yükleme sınırı artarsa bu da artmalı.
- **Denendi (bu bilgisayarda, geçici ayrı PostgreSQL ile, Docker'sız):** boş veritabanından açılış,
  derleme, ikinci açılışta verinin korunması; şifresiz erişim denemeleri, yanlış şifre sınırı,
  13 MB PDF yükleme, tarayıcıda telefon boyutunda giriş. Asıl veritabanına yazılmadı.
- **Denenmedi:** Docker görüntüsünün kendisi. Bilgisayarda yaklaşık 1 GB boş bellek kaldığı için
  Docker Desktop açılmadı; yalnızca `docker compose config` doğrulandı. İlk gerçek derleme sunucuda
  (ya da bellek boşken burada) yapılacak.
- **Bilinen eksik:** yayında e-posta yok, "Büroya gönder" hata verir.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.
- **Sırada (40b):** kullanıcının onayıyla sunucuya kurulum, sonra gerçek telefonda deneme.

### 24.12.2026 · Claude (yayın yeri: kullanıcının Contabo sunucusu; kod değişmedi)

- Kullanıcının kendi Contabo sunucusu var; demo sürüm oraya kurulacak, Railway'e gerek kalmadı.
  Sunucu adresi ve anahtar bu depoya yazılmaz.
- Sunucuya yalnızca okunarak bakıldı: Ubuntu 24.04, 6 çekirdek, 12 GB bellek (yaklaşık 10 GB
  kullanılabilir), 167 GB boş disk, Docker ve Compose kurulu, takas alanı yok.
- Orada başka canlı siteler var, hepsi ortak bir Caddy konteynerinin arkasında (80/443). Staj Takip
  ayrı klasör, ayrı Compose projesi ve kendi veritabanıyla kurulacak; dışarı port açılmayacak.
- Caddy'ye adres eklemek onu yeniden başlatmayı gerektiriyor, bütün siteler birkaç saniye kesilir:
  sunucuya kurulum ve bu adım için kullanıcıdan ayrıca onay alınacak.
- **Sırada:** erişim şifresi ekranı, Docker dosyaları, burada deneme. Gerçek öğrenci verisi KVKK
  konusu okulla netleşmeden konmayacak.

### 24.12.2026 · Claude (yayına alma araştırması; kod değişmedi)

- **Karar verilmedi**, kullanıcı seçecek. Öneri: demo verilerle Railway Hobby (en az 5 $/ay,
  Amsterdam bölgesi var); gerçek öğrenci verisi için okulun sunucusu ya da Türkiye'de sunucu.
- İhtiyaç (bu bilgisayarda ölçüldü): sunucu en çok 209 MB (yalnızca giriş sayfası istendi), EK-1
  okuma süreci en çok 418 MB, aynı anda en çok 2 tane; yani en az 1 GB, rahatı 2 GB. Kalıcı disk
  gerekir (`.staj-dosyalari`).
- Elenenler: Vercel (kalıcı disk yok, yanıt sınırı 4,5 MB; dosyalar 15 MB'a çıkıyor), Render (2 GB
  sunucu 25 $ + veritabanı 6 $), Hetzner (ucuz paketler ekimde satışta görünmüyordu).
- Yayından önce gerekli: demo hesaplar herkese açık olduğundan siteye erişim şifresi; yeni
  veritabanı; e-posta yalnızca yerele gidiyor. OpenAI çağrıları localhost dışında zaten kapalı.

### 22.12.2026 · Claude (iş 39: danışman kapsamı)

- Açık soruydu; kullanıcı kararı bana bıraktı ("önerini yapalım"). Seçilen: danışman yalnızca kendi
  öğrencilerini görür. Kimlikle (`Ogrenci.danismanId`), adla değil.
- `Ogrenci` tipine `danismanId` eklendi (prisma-depo, sahte-depo, `mock-data.ts` öğrencilerine
  `dan-1`/`dan-2`; demo danışman kimlikleri artık buradan geliyor, değerler aynı).
- Ekran: `/danisman` listesi oturumdaki danışmana göre süzülür (önbellekli ortak veriden, Suspense
  içinde). Yazma: `notIsaretiniKaydet` kilitten sonra öğrencinin danışmanına bakar; başkasının
  öğrencisi 404, işlem kaydı yazılmaz (`not-girisi.test.ts`).
- Giriş ekranına ikinci danışman (Doç. Dr. B. Şahin) eklendi: tek tamamlanan staj (Selin) onun
  öğrencisi; Demir'in listesi artık boş ("Not girişi bekleyen öğrenci yok").
- Denendi: Demir boş liste, Selin'e işaret 404; Şahin Selin'i görüyor, işaret ve geri alma 200.
  Deneme işlem kayıtları silindi; sayılar başvuru 11, işlem 73, bildirim 4.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 22.12.2026 · Claude (iş 38: mobilde uygulama hissi)

- Telefonda (lg altı) üstteki menü düğmesi kalktı; altta yüzen cam çubuk geldi (`AltCubuk`,
  `yan-menu.tsx`). Öğrenci: Ana sayfa, Başvurum, Defter, Asistan, Menü. Komisyon: İncelenecek,
  Düzeltmede, Sorular, Staj sonu (sayaçlarıyla), Menü; Sigorta, Firmalar, Ayarlar menüde ve
  oradayken "Menü" seçili görünür. Danışman: Notlar, Menü. "Menü" eski çekmeceyi açar; kapanınca
  odak düğmeye döner (`menu-denetimi.tsx`).
- Cam görünüm: yarı saydam kart zemini + bulanıklık + 1px çerçeve; yeni renk yok.
- `viewportFit: "cover"`; üst çubuk ve alt çubuk `env(safe-area-inset-*)` boşluklarını kullanır,
  ana alanın altında çubuk kadar boşluk var. Bildirim kutusu (toast) çubuğun üstünde açılır.
- Yüzen asistan düğmesi telefonda gizli (çubukta Asistan sekmesi var); masaüstünde aynı.
- Telefonda sayfa başlıkları 28px. Dokununca çıkan gri kutu kapatıldı, sekmelerde basılma görünümü.
- PWA bildirimi (manifest, ikonlar) zaten vardı; değişmedi.
- Denendi (390×844 benzetim): üç rolde seçili sekme doğru, yatay taşma yok, çekmece açılıp
  kapanıyor, masaüstünde çubuk gizli. Gerçek telefonda denenmedi.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında), build.

### 22.12.2026 · Claude (iş 37: komisyon menüsü)

- Menü adrese bakıyordu, ayrıntı adresi ise hep `/komisyon/basvuru/[id]` idi; Düzeltmede ve Staj
  sonu kayıtlarında "İncelenecek" seçili görünüyordu. Yeni adresler: `/komisyon/duzeltme/[id]`,
  `/komisyon/staj-sonu/[id]`. Ortak sayfa `app/komisyon/basvuru-detayi.tsx`: başvuru başka listenin
  adresinden açılırsa (bildirim bağlantısı, karar sonrası yenileme, eski yer imi) doğru adrese
  yönlendirir. Bağlantılar `kuyrukYolu` ile kurulur (kuyruk, önceki/sonraki, firma sayfası).
  Bildirimler eski adresi tutmaya devam eder, yönlendirme düzeltir.
- Denendi: her listede menü ve başlık doğru; bildirimden açılan staj sonu kaydı Staj sonu altında;
  düzeltme gönderilince sayfa kendiliğinden Düzeltmede'ye geçti; yanlış listeden açılan kayıt
  doğru adrese gitti; olmayan kayıt 404. Tamamlanan kayıtlar İncelenecek altında kalır (liste yok).
- Yeni adres tipleri için `npx next typegen` gerekti (dev sunucusu da üretir). `next build` geçti.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında). Deneme
  kayıtları silindi; sayılar başvuru 11, işlem 73, bildirim 4. OpenAI kullanılmadı.

### 22.12.2026 · Claude (iş 36: fotoğraflardan defter PDF'i)

- Defter yüklemesinde (`BelgeYukle fotograflar`) PDF ya da sayfa fotoğrafları seçilebilir. Karışık
  seçim reddedilir. Fotoğraflar `components/belgeler/sayfa-duzeni.tsx` ekranında sıralanır (öne/geri
  al, çıkar, sayfa ekle); "PDF yap ve yükle" telefonda her fotoğrafı küçültür (`resmiKucult`;
  ≤25 sayfa 1800 px/0,75, fazlası 1500 px/0,70; 15 MB'ı aşarsa bir kez daha küçük), tuvalden
  geçtiği için konum bilgisi gitmez, `lib/belgeler/fotograftan-pdf.ts` (pdf-lib, istemcide
  dinamik yüklenir) her fotoğrafı kendi oranında, kısa kenarı A4 genişliğinde bir sayfa yapar.
  Sunucu değişmedi: yalnızca PDF gelir, var olan PDF denetimi geçerli.
- Denendi (telefon görünümü, Ece deneme stajı): 4 sentetik 12 MP sayfa fotoğrafı sıralanıp 1,3 sn'de
  347 KB PDF oldu, sıra doğru; 30 fotoğraf 4,6 sn'de (masaüstü işlemci; telefonda daha yavaş)
  1,8 MB, yazılar okunuyor. Komisyon ekranı aynı PDF'i gösterir.
- Hata bulundu ve düzeltildi: önizleme adresleri etki temizliğinde siliniyordu; geliştirme
  modunun çift bağlaması ilk seçilen fotoğrafların önizlemesini kırıyordu. Artık ekran kapanırken
  silinir.
- Gerçek telefonda denenmedi (kamera/galeri seçici, HEIC, telefon belleği). `next build` geçti.
  Deneme kayıtları silindi; sayılar başvuru 11, işlem 73, bildirim 4. OpenAI kullanılmadı.

### 22.12.2026 · Claude (iş 35: tarayıp yükleme ve teslim denemesi)

- Ece'nin deneme stajında telefon görünümünde (390 px) ve komisyon masaüstünde baştan sona
  denendi: PDF (30 sayfa, 850 KB) yüklendi, "Defteri komisyona teslim et" açıldı, teslimle
  STAJ_SONU_INCELEME; komisyona bildirim düştü, PDF komisyon ekranında açıldı; komisyon "Sayılmaz"
  + gerekçeyle düzeltme istedi; öğrenci notu gördü, 2. sürümü yükleyip yeniden teslim etti;
  komisyon onayladı → TAMAMLANDI. Mailpit kapalıydı (e-posta yalnızca günlüğe hata yazar).
- Düzeltilenler: düzeltmede öğrenciye "Yalnızca işaretli sayfaları yükle" deniyordu, oysa her
  sürüm defterin tamamı sayılıyor → "Defterin tamamını yeniden yükle", durum mesajı da buna göre.
  Komisyonun hazır gerekçesine "Yüklenen belgeyi incele: Yeni sürüm komisyon incelemesini
  bekliyor." sistem cümlesi giriyordu → bu madde hazır metne girmez. Telefonda "PDF · en fazla
  15 MB" ikiye bölünüyordu → tek parça.
- Açık kalanlar "Sıradaki işler" 36'da (fotoğraftan PDF, komisyon menüsü).
- Deneme sırasında oluşan belge, dosya, işlem kaydı ve bildirimler silindi; Ece'nin deneme stajı
  yeniden STAJDA (günlük ve fotoğraflar duruyor). Sayılar: başvuru 11, işlem 73, bildirim 4.
- Denetimler: tsc, eslint, vitest (bilinen iki `prisma-depo.db.test.ts` hatası dışında). OpenAI
  kullanılmadı.

### 22.12.2026 · Claude (iş 34: günlüğe fotoğraf)

- Tablo `GunlukFotografi` (geçiş `20261222040000_gunluk_fotografi`, yalnızca ekler; başvuru
  silinince satırlar gider, dosyalar gitmez). Dosyalar belgelerle aynı yerde, `.staj-dosyalari/`.
- Telefonda/tarayıcıda `lib/gunluk/kucult.ts`: tuvale çizip uzun kenarı 1600 piksel JPEG yapar
  (HEIC de açılabiliyorsa JPEG olur, EXIF ve konum tuvalden geçmez). Deneme: 4032×3024 fotoğraf
  250 KB'tan 41 KB'a indi (sentetik, sade görüntü; gerçek fotoğrafta ~300–500 KB beklenir).
- Sunucu istemciye güvenmez: `lib/gunluk/jpeg.ts` gerçekten JPEG mi diye bakar, boyutu okur,
  EXIF/XMP/yorum bölümlerini ve bitişten sonra eklenmiş veriyi (hareketli fotoğraf) atar;
  renk için JFIF, ICC ve Adobe kalır. Fotoğraf adresi önbelleğe alınmaz (`no-store`). Sınır 2 MB, 3200 piksel.
  Gün başına 5 sınırı başvuru satırı kilitlenerek denetlenir; gün kuralları nottakiyle aynı.
- Adresler: `POST /api/basvurular/[id]/gunluk/fotograf?gun=`, `GET`/`DELETE …/fotograf/[fotoId]`;
  yalnızca başvurunun sahibi öğrenci. Yeni fotoğraf eklenince `IslemKaydi` ya da bildirim yok.
- Günlükte gün metninin altında küçük resimler, büyütme, silme, "Fotoğraf" düğmesi; fazla seçilince
  ilk kalan kadarı eklenir. Defterde fotoğraflar notun altına, oranı korunarak, sayfa başına iki
  tane sığacak boyda konur (Word'de denendi: 4 fotoğraf iki sayfaya yayıldı, alt bilgi aynı gün).
- Başlangıçta fotoğraf adresi `max-age=3600` veriyordu: Elif olarak Ece'nin fotoğrafı tarayıcı
  önbelleğinden 200 geldi (sunucu 404 veriyordu). Ortak bilgisayarda sızıntı olurdu; `no-store` yapıldı.
- Tarayıcıda denendi: başka öğrenci Ece'nin gerçek fotoğrafını okuyamıyor, silemiyor, ekleyemiyor
  (404); gelecek gün ve hafta sonu 400; 6. fotoğraf eklenmiyor; yalnızca fotoğrafı olan gün listede
  "1 fotoğraf"; TAMAMLANDI'da küçük resimler var, ekleme/silme yok, sunucu 409. 6 MB'lık 4032×3024
  sentetik fotoğraf telefonda ortalama 259 KB'a iniyor (yükleme ~1 sn). 25 fotoğraflı defter 6,6 MB,
  1,9 sn'de iniyor; Word'de 30 sayfa, 25 resim, alt bilgiler doğru. `next build` geçti.
- Not: veritabanını betikle değiştirince (deneme aşaması) sayfa önbellekteki başvuruyu gösterir;
  sunucuyu yeniden başlat. Gerçek akışta aşama değişince önbellek yenilenir.
- Denetimler: tsc, eslint (İş 31'den kalan `<a>` takvim bağlantısı uyarısı gerekçeyle susturuldu),
  vitest; bilinen iki `prisma-depo.db.test.ts` hatası (kullanıcının kendi verisi ve Ece'nin deneme
  başvurusu) dışında geçti. Gerçek telefonda denenmedi; HEIC yalnızca tarayıcı açabiliyorsa çalışır.
- Ece'nin deneme stajında 25 sentetik fotoğraf var (7–11 ve 21 Aralık). Deneme verisi silinirken
  `.staj-dosyalari/` içindeki dosyaları da sil (satırlar başvuruyla birlikte gider).
- OpenAI kullanılmadı. Sıradaki iş kullanıcıyla seçilecek.

### 22.12.2026 · Claude (iş 33: günlükten staj defteri)

- Bölüm şablonları (el kitabındaki bağlantılar, kullanıcı izniyle indirildi):
  `docs/kaynaklar/orijinal/staj-defteri-{kapak,sayfa}.docx`, kopyası `src/lib/defter/`.
- `lib/defter/word.ts` (jszip doğrudan bağımlılık oldu, sürüm exceljs'in getirdiğiyle aynı):
  kapak doldurulur (bölüm, ad, numara, staj türü, yeri, tarihler); T.C. kimlik no, teslim tarihi,
  imza ve danışman elle (kimlik no tutulmuyor; danışman satırı logonun yanında küçük el yazısı
  alanı). Her iş günü ayrı Word bölümü, kendi alt bilgisiyle (Tarih, Konu = notun ilk satırı, Kaşe
  ve İmza, PAGE alanıyla Sayfa No). Metin 12 punto Arial. Not yazılmamış gün boş sayfa.
- Şablon tuzakları: kapaktaki `evenAndOddHeaders` çift sayfaların alt bilgisini siliyordu
  (kaldırıldı); kapak başlığı `docProps/core.xml` başlığına bağlı ("STAJ DEFTERİ"); kapağın
  sondaki boş paragrafı ikinci boş sayfa açıyordu (atılır).
- `GET /api/basvurular/[id]/gunluk` artık .txt yerine `staj-defteri.docx` verir; günlükte
  "Defteri indir". `next.config.ts`'e şablonlar eklendi.
- Doğrulama: belge Word'de (COM) açılıp PDF'e çevrildi ve sayfalar resim olarak incelendi; uzun not
  aynı alt bilgiyle sonraki sayfaya geçiyor. Tarayıcıdan yazıp hemen indirince son not belgede.
  Testler: bilinen `prisma-depo.db.test.ts` hatası ile Ece'deki geçici deneme stajından gelen hata.

### 22.12.2026 · Claude (iş 32: staj günlüğü)

- Yeni tablo `GunlukKaydi` (başvuru + gün tekil), geçiş `20261222030000_staj_gunlugu` yalnızca
  tablo ekler: `npx prisma generate`, `npm run db:deploy`, sunucuyu yeniden başlat.
- Notlar bilerek `VeriDeposu`, `Basvuru` tipi ve ortak önbellek dışında (`lib/gunluk/kayit.ts`):
  komisyon ekranlarına ve asistana gitmez. Kayıtta işlem kaydı ya da bildirim yazılmaz.
- `lib/gunluk/plan.ts`: iş günleri (`kurallar.ts`'e eklenen `isGunleri`; `isGunuSay` artık onu
  sayar), haftalar, yazma kuralı (STAJDA ve STAJ_SONU_*: bugün ve geçmiş iş günleri; TAMAMLANDI'da
  yalnızca okunur), en fazla 10.000 karakter, boş not kaydı siler, dosya metni.
- `PUT/GET /api/basvurular/[id]/gunluk`: sahiplik sorguda (`ogrenciId`). GET, UTF-8 imli .txt.
- Ekran (`ogrenci/defter/staj-gunlugu.tsx`): Notion düzeni; solda haftalara ayrılmış günler (dar
  ekranda üstte yatay şerit), sağda çerçevesiz yazı sayfası, "Başlıklarla başla" şablonu. Kaydet
  düğmesi yok: yazma durunca, gün değişince, odak çıkınca ve sayfadan çıkarken kaydeder; hata olursa
  not ekranda kalır, "Tekrar dene". Stajdayken günlük tanıtım kartının yerini alır; ana sayfa
  düğmesi "Günlüğünü yaz".
- Doğrulama: Ece'ye geçici `STAJDA` başvurusu (7 Ara 2026 – 4 Oca 2027, Yılbaşı atlanır) ve
  sentetik notlar eklenip denendi: yazma, gün değiştirme, sayfadan çıkıp dönme, bağlantı kopması,
  silme, yazıp hemen indirme, 1440/1024/374px. Ardından silindi (başvuru 10, günlük 0, işlem 73,
  bildirim 4: öncekiyle aynı). `prisma-depo.db.test.ts`'teki bilinen tek hata sürüyor (kullanıcının
  kendi soru verisi). Gerçek telefonda denenmedi. OpenAI isteği yapılmadı.
- Ek denetim: tarayıcının geri tuşu (uygulama içi ve tam sayfa) notu korur; kayıt, yazma durduktan
  yaklaşık 1,7 sn sonra biter; TAMAMLANDI'da salt okunur görünüm; `next build` geçti. Boş bırakılan
  şablon "yazıldı" sayılmaz (`notDolu`). İndirilen .txt yalnızca bayt olarak denetlendi.
- **Geçici deneme verisi duruyor:** kullanıcı denesin diye Ece'de `b-gecici-gunluk` (STAJDA,
  "Deneme" dönemi) ve sentetik notları var. Silinince notlar da silinir (cascade); bu başvuru
  üzerinde belge yükleme ya da teslim yapılmamalı (işlem kaydı silmeyi engeller). Silinince
  sunucu yeniden başlatılmalı (önbellek).

### 22.12.2026 · Claude (iş 31: takvime ekleme)

- `GET /api/basvurular/takvim`: oturumdaki öğrencinin son başvurusundan .ics
  (`lib/takvim/ics.ts`, paket eklenmedi). Tam gün olaylar: belgeler için son gün (taslak ve
  düzeltmede), staj başlangıcı, bitişi; her biri bir gün önce 09.00'da uyarır. Geçmiş tarih yok.
- Menüdeki tarih kartında "Takvimime ekle". Takvime kopyalanır, abonelik değildir: tarih
  değişirse yeniden eklenmeli (kimlikler sabit).
- Doğrulama: dört demo öğrenci, 1440 ve 374px, birim testleri. Gerçek telefonda ya da takvim
  uygulamasında açılmadı. OpenAI isteği yapılmadı.

### 22.12.2026 · Claude (iş 30: öğrenciye başvuru geçmişi)

- `lib/domain/ogrenci-gecmisi.ts`: işlem kayıtlarını öğrencinin diline çevirir. İzin listesidir;
  **yeni bir `islem` metni eklenirse öğrencinin görmesi için `GORUNUM` tablosuna da eklenmeli.**
  Hoca adı, büro adresi ve dosya adı geçmez.
- Ana sayfada "Staj sürecin" altında kart: son 3 olay, gerisi `<details>` ile açılır.
- Yeni geçiş `20261222020000_islem_not_metni`: `IslemKaydi.notMetni`. Düzeltme gerekçesinin
  tamamı artık geçmişe yazılır (`detay` ilk satır); eski kayıtlarda boş. **Çeken kişi
  `npm run db:deploy` ve `npx prisma generate` çalıştırıp sunucuyu yeniden başlatmalı.**
- Süreç listesindeki sabit "Doç. Dr. H. Güneş incelemeye aldı" metni "Komisyon" oldu.
- Doğrulama: 1440 ve 374px, dört demo öğrenci; uzun geçmiş geçici kayıtlarla denendi, kayıtlar
  silindi. Komisyon kararı arayüzden verilmedi; notun kaydı birim testiyle. OpenAI isteği yok.

### 22.12.2026 · Claude (iş 29: son gün hatırlatması)

- Kural ve yazma `src/lib/hatirlatma/son-gun.ts`; zamanlayıcı `zamanlayici.ts`, sunucu açılırken
  `src/instrumentation.ts` kurar. Açılışta ve her saat bakar, Türkiye saatiyle 09.00'dan önce
  göndermez. Yalnızca taslak ve düzeltme bekleyen başvurular.
- Uygulama eşik günü kapalıysa hatırlatma sonraki açılışta gerçek kalan günle gider.
- Yeni geçiş `20261222010000_bildirim_anahtar`: `Bildirim.anahtar` (boş olabilir, tekil). Her
  başvuru, son gün ve eşik için bir kez gönderilir. **Çeken kişi `npm run db:deploy` ve
  `npx prisma generate` çalıştırıp geliştirme sunucusunu yeniden başlatmalı.**
- E-posta mevcut `bildirimleriEpostala` ile, yalnızca Mailpit'e. Gidemeyen e-posta yeniden denenmez.
- Sürekli çalışan Node sunucusu varsayılır; sunucusuz (serverless) yayında zamanlayıcı dışarıdan
  tetiklenmeli.
- Doğrulama: saat geçici olarak 04.06.2027 yapılıp sunucu yeniden açıldı; Zeynep'e bir bildirim ve
  bir e-posta gitti, zilden düzeltme satırı açıldı. Deneme bildirimi silindi, ileti Mailpit'te
  duruyor. OpenAI isteği yapılmadı.

### 22.12.2026 · Claude (iş 28: ana sayfadan işe geçiş)

- Kullanıcı 15 tasarım maketini beğenmedi: mevcut tasarım kalıyor, mor kullanılmıyor, yalnızca
  işlev ve yerleşim ekleniyor (`KARARLAR.md` 34).
- Ana sayfa durum kutusu: düzeltmede "Düzeltmeye başla" (ilk işaretli belgeye), taslakta
  "Başvuruya devam et" (`ogrenci/page.tsx`, `basvuruEylemi`).
- Süreç listesinde satırın tamamı tıklanır. Sıra öğrencideyse formdaki belge satırına
  (`#belge-<TÜR>`, `belgeCapasi`), değilse yüklenen son dosyaya yeni sekmede gider. Dosyası
  olmayan örnek kayıtlarda bağlantı yok.
- Menüdeki tarih kartının altında "Belgeler için son gün" (`belgeSonGunu`, md. 21): yalnızca
  taslakta ve düzeltmede. Tarih geçtiyse kırmızı.
- Başvuru formu geri sayımı sabit demo tarihiyle yapıyordu; artık `raporGunu()`.
- Avatar renklerinden lila çıkarıldı, yerine açık gri.
- Doğrulama: 1440, 1024 ve 374px, dört demo öğrenci, başsız Chrome; tsc ve lint temiz. Bilinen
  `prisma-depo.db.test` hatası sürüyor. Yüklenmiş gerçek dosyanın yeni sekmede açılması
  tarayıcıda denenmedi (demo kayıtlarda dosya yok). OpenAI isteği yapılmadı.

### 21.12.2026 · Claude (iş 27c: ana sayfa yerleşimi, kenar menüsü, logo)

- Kullanıcı yan panelde işaretleyerek istedi (`KARARLAR.md` 33):
  - Ana sayfa iki sütun: solda durum kutusu ve "Staj sürecin", sağda 380px asistan. Asistan
    geniş ekranda (xl) yapışkan ve ekran boyu; konuşma ortada kayar.
  - "Sıradaki tarih" kartı kalktı (`lib/domain/staj-sayaci.ts` ve testi silindi). Yerine kenar
    menüsünün altında takvim yapraklı "Staj başlangıcı" kartı (`uygulama-kabugu.tsx`,
    `StajTarihiKarti`); stajdayken "Staj bitişi", sonrasında gizli.
  - Kenar menüsü yüzen beyaz panel: logo + rol adı, "Menü" başlığı, ikon kutulu öğeler, aktif
    öğe mavi. Komisyon ve danışmanda da aynı görünüm.
  - Yeni logo ve asistan işareti `components/marka.tsx` (SVG). `.k-logo` artık hiçbir yerde
    kullanılmıyor (CSS'te duruyor). Yüzen asistan düğmesi yeni işareti kullanıyor.
  - Aşama çizgisi beş adım: Sigorta gösterilmiyor; Not adımı not girilince yeşil (`#7ef0b0`).
  - Süreç satırlarında etiket dar ekranda alta kayar (375px'te taşma vardı).
- Doğrulama: 1440, 1280 ve 374px; tsc, lint temiz; testler 388 geçti, bilinen
  `prisma-depo.db.test` hatası sürüyor. OpenAI isteği yapılmadı.
- Ek (kullanıcı: "asistan kompakt olsun, gözden kaçmasın"):
  - Başvurusu olmayan öğrencinin ana sayfasında asistan yoktu (yüzen düğme de ana sayfada
    gizli); artık orada da sağ sütunda.
  - Asistan kartı: kısa alt başlık; konuşma yokken açıklama ve hazır sorular gövdede alt alta
    liste, konuşma varken altta yalnızca yazma kutusu; kısa ipucu metni.
  - Dar ekranda asistan durum kutusunun hemen altında (ızgara sırası), süreç listesi sonra.
  - Masaüstü kontrolü başsız Chrome ekran görüntüsüyle (1440/1280/1024), yan panel dar.

### 21.12.2026 · Claude (iş 27b: başvuru formu ve hazır belgeler)

- Kullanıcı istedi: öğrenci bilgileri güzel bir formdan girsin, sistem gerekli belgelere yazsın,
  öğrenci indirsin ya da dosya olarak paylaşsın (`KARARLAR.md` 31, 32).
- `ogrenci/basvuru/basvuru-formu.tsx`: sol panel dört numaralı adım (Bilgilerin, Staj
  bilgileri, Belgelerin hazır, İmzalat ve yükle); tamamlanan adımın numarası onay işareti olur.
  Kayıt, gönderim ve ön kontrol mantığı değişmedi.
- `ogrenci/basvuru/hazir-belgeler.tsx`: "Belgelerimi hazırla" EK-1, EK-3 ve (ücretliyse) Ek 2'yi
  bir kez ister, `File` olarak tutar; bilgiler değişince "Yeniden hazırla" ister (her EK-1
  isteği `Ek1Cikti` kaydı açtığı için tekrar istemez). İndir; `navigator.canShare` varsa tekil
  ve toplu "Paylaş" doğrudan dokunuşla `navigator.share` çağırır.
- `lib/hazir-belgeler/`: şablonlar `docs/kaynaklar/orijinal`'den kopyalandı. `degerler.ts`
  (saf): Ek 2 AcroForm alanları (adı anlamsız olanlar konumdan eşlendi) ve EK-3 3. satırı
  (A–U). `uretici.ts`: Ek 2 pdf-lib ile Noto Sans görünümüyle doldurulur, alanlar düzenlenebilir;
  EK-3 exceljs ile şablon üzerine yazılır. 4 test (Türkçe harf, boş alanlar, başlıklar).
  Ek 2 çıktısı görüntüye çevrilip kutular kontrol edildi. Ek 2 ~1,46 MB: şablonun kendisi.
- API `POST /api/basvurular/hazir-belge?tur=ek2|ek3`: EK-1 yolundaki kurallar (aynı köken,
  öğrenci, taslak/düzeltme, düzeltmede firma kayıtlı), ücretsizde Ek 2 400. Saklanmaz.
  `next.config.ts` dosya izlemesine şablonlar eklendi. EK-1 alan listesine dokunulmadı.
- Denendi: Ece (başvurusu yok) ile firma, tarih, ücretli → üç belge hazırlandı, türler ve
  dosya adları doğru; Zeynep (düzeltme) firma kilitli, komisyon notu görünüyor; 375px taşma yok.
  Masaüstü tarayıcıda paylaşma menüsü olmadığından yalnızca İndir çıktı; gerçek paylaşım
  telefonda denenmedi. Deneme Ece için bir `Ek1Cikti` kaydı bıraktı (başvurusuz, zararsız).
- tsc, lint, iki derleme temiz. 393 testten yalnızca `prisma-depo.db.test` düşüyor (iş 27a'daki
  neden: kullanıcının sorduğu soru; seed çalıştırılmadı). OpenAI isteği yok.

### 21.12.2026 · Claude (iş 27a: öğrenci ana sayfası)

- Kullanıcı istedi: hizalama bozuk, sayaç anlamsız, asistan kartı sıkışık, durum kutusu büyük.
- `lib/domain/staj-sayaci.ts` artık `siradakiTarih`: taslak/düzeltmede son yükleme günü
  (başlangıç − 20 gün), onaya ve sigortaya kadar staj başlangıcı (sigortada SGK notu), stajda
  bitiş; staj sonunda tarih uydurmaz (defter teslimi duyuruda). 7 gün kala ya da geçince kart
  turuncu çerçeveli. 4 test. Eski `stajSayaci` ve rakam kutuları kaldırıldı.
- `ogrenci/page.tsx`: mavi kutu ~160px (başlık 22px, notlar ve eylem sağda), üst satır
  `xl:[1fr_300px]`, asistan ve süreç tüm genişlikte; ölçümle sol/sağ kenarlar eşit.
  xl altında tarih kartı tek satır. `asistan-karti.tsx` yüksekliği içeriğe göre, başlıkta
  "Sorularım" bağlantısı (`/ogrenci/asistan#sorularim`, bölüm yüklenince kendisi kayar).
- 1440, 1024 ve 375px'te denendi, yatay taşma yok. OpenAI isteği yok.
- `prisma-depo.db.test` bir test düşüyor: kullanıcının uygulamada sorduğu soru fazladan grup.
  Kullanıcının verisi silinmesin diye seed çalıştırılmadı; seed sonrası geçer.

### 21.12.2026 · Codex (iş 26, EK-1 iletişim alanı)

- `src/lib/ek1-pdf/taramayi-oku.mjs` hizalanmış iletişim kutusunun ortasındaki boşluğu
  bulur. E-posta ve telefonu ayrı satırlarda, farklı ölçeklerde yerel Türkçe Tesseract ile
  okur. Güveni en az 75 olan iki okuma uyuşmalıdır. Modelin © okuduğu simgede @ biçimini
  görüntüde ayrıca kontrol eder. Beklenen profil bilgisi OCR sürecine verilmez.
- `karsilastirma.ts` satırları ayrı karşılaştırır. Fark için değişen satırda en az 88 güven
  gerekir. Eksik veya belirsiz iletişim elle incelenir. Tek satır için mevcut blok okuması sürer.
  Önceki yüklemelerin saklanmış sonuçları değiştirilmedi. Yeni bağımlılık ve göç yok.
- `karsilastirma.test.ts` ve `tarama.test.ts` ile altı yeni test eklendi. Ayrı PostgreSQL'de
  390 test geçti. Tür kontrolü, lint ve veritabanlı/veritabanısız üretim derlemeleri geçti.
  Sentetik 11 öğrencinin 11'inde iki satır eşleşti. Ece'nin iletişim bilgisiyle
  hazırlanan 220 dpi görüntü taramasında 9 alan eşleşti. Gerçek © basılan örnek okunamadı kaldı.
  Chrome'da sentetik imzalı normal ve 90 derece döndürülmüş taramada iletişim eşleşti.
  Değiştirilen bitiş tarihi, sürüm geçişi, başka öğrencinin kodu ve kodsuz PDF doğrulandı.
- Gerçek öğrenci belgesi ve OpenAI API kullanılmadı. Sıradaki iş 27 kullanıcıyla belirlenecek.

### 21.12.2026 · Codex (iş 25, istatistikler ve sayaçlar)

- `komisyon/sigorta/` ve `lib/domain/istatistik.ts` dönem başvurularını ve bunlara bağlı
  kararları sayar. Başvurusu olmayan eski örnek kararlar ve taslaklar sayılmaz. Dönem seçimi
  için son oluşturulan gönderilmiş başvurunun dönemi kullanılır ve panelde adı gösterilir.
  Gönderim listesi tüm dönemlerdeki bekleyenleri içerir. Karar süresi ilk gönderimden ilk
  karara kadardır. İki grafikte de aynı sekiz hafta kullanılır, ayı karar günü belirler.
- `komisyon/sorular/` PostgreSQL'de iş 24 ile başlayan SohbetKaydi üzerinden yalnızca toplamları
  okur. Yerel hesaplar ve arşiv yanıtları dahildir. Kapsam dışı mesajlar ve önceki örnek gruplar
  sayılmaz. Bu nedenle boş sohbet tablosunda bekleyen gruplar varken yedi günlük özet sıfır
  olabilir. Veritabanısız demoda `lib/domain/sorular.ts` her sorunun kendi tarihini kullanır.
- `lib/veri/okuma.ts` içinde raporGunu canlıda istek anında Türkiye gününü, demoda sabit günü verir.
  `lib/domain/staj-sayaci.ts` ve `ogrenci/page.tsx` başlangıca veya bitişe kalan takvim gününü,
  staj sonunda cumartesi tercihine göre iş günü süresini gösterir. Onaydan sonraki eski
  başvurularda eksik arşiv belgeleri adım sayısını düşürmez. Not işareti varsa bekleniyor yazmaz.
- `komisyon/basvuru/[id]/inceleme.tsx` tüm belgelerin kontrollerini toplar. Elle incelenecek
  kontrolün belge adı hem kartta hem listede hem düzeltme gerekçesinde yer alır.
- 384 test, tür kontrolü, lint ve iki üretim derlemesi geçti. Chrome'da ayrı PostgreSQL ile
  8 başvuru, haftalık ve aylık 3 onay ve 2 düzeltme, 29 belge kontrolü, tamamlanan stajda
  8/8 adım doğrulandı. Tarih ve kapsam sınırlarını içeren 6 sentetik kayıttan 3 staj sorusu
  ve 2 yanıt sayıldı. Veritabanısız demo da denendi. OpenAI API çağrısı ve yeni göç yok.
- Sıradaki iş 26 kullanıcıyla belirlenecek.

### 21.12.2026 · Codex (iş 24, öğrenci sohbet geçmişi)

- Kurulum için `npm run db:deploy` ile `20261220235500_ogrenci_sohbeti` göçünü uygula,
  `npx prisma generate` çalıştır ve sunucuyu yeniden başlat. Göç yalnızca ayrı test ortamına
  uygulandı. Mevcut veriyi korumak için seed çalıştırma. Demo seed kullanıcılarla birlikte
  sohbet kayıtlarını da siler.
- `prisma/schema.prisma` ve `lib/asistan/soru-yazici.ts` içinde SohbetKaydi öğrenci kimliği,
  soru, zaman ve gösterilen yanıtı (hesap, kaynak ve aktarım bilgisi dahil) saklar. Gerekli
  komisyon kaydı ve bildirimler aynı işlemde yazılır. Hatalar ve reddedilen girdiler kaydedilmez.
- `api/asistan/route.ts` içinde POST tarih hesabı ve arşivi modelden önce kontrol eder.
  Geçmiş modele gönderilmez. GET ve `lib/asistan/sohbet-okuma.ts` oturumun kendi kayıtlarını
  25 çift halinde okur. Farklı sekmede hesap değişirse eski ekranın isteği 409 alır.
  Sorularım sunucuda öğrenci kimliğine göre süzülür. Adaşlar ayrı değerlendirilir.
- `ogrenci/layout.tsx` ve `components/asistan/sohbet.tsx` üç görünümde ortak durum sağlar.
  Kart son çifti, küçük pencere güncel konuşmayı, asistan sayfası eski mesajları da gösterir.
  Sabit konuşmalar kaldırıldı, öneri düğmeleri korundu. Eski komisyon kayıtlarından sohbet
  üretilmedi. PostgreSQL yoksa sohbet bellekte kalır ve yenilemede sıfırlanır.
- Doğrulamada OpenAI API kullanılmadı. Ayrı PostgreSQL ile 377 test geçti (4 yeni).
  Tür kontrolü, lint, veritabanlı ve veritabanısız üretim derlemeleri geçti. Chrome’da yeni
  oturum, üç görünüm, 27 çiftle sayfalama, yerel hesap, onaylı arşiv, komisyona aktarım,
  kişisel veri reddi, farklı öğrenci ve komisyon erişim sınırları ve geçici demo denendi.
- Sıradaki iş 25 kullanıcıyla belirlenecek.

### 20.12.2026 · Codex (iş 23, mobil uyumluluk ve PWA)

- `komisyon/sigorta/` altında liste 768 pikselden dar ekranda kartlara dönüşür. Aynı seçim
  ve gönderim mantığı kullanılır. Dosya adı, geçmişteki alıcılar ve grafik açıklaması ekrana uyar.
- `components/ui/index.tsx` ve `ogrenci/basvuru/basvuru-formu.tsx` içinde küçük ekranlarda
  zil başlığın yanında, işlemler alt alta. Seçenekler ve PDF indirme alanı genişliğe uyar.
  `components/ui/etkilesim.tsx` içinde gönderim etiketi ve geçici bildirim genişliği ayarlandı.
- `src/app/manifest.json`, `layout.tsx`, `icon.png`, `apple-icon.png` ve `public/staj-*.png`
  mevcut logoyu kullanır. Başlangıç yolu /, görünüm standalone. Çevrimdışı kullanım yok.
  Telefonda kurulum için erişilebilir HTTPS yayını gerekiyor. Tarayıcı menüsünden ana ekrana eklenir.
- OpenAI API çağrısı yapılmadı. Yeni bağımlılık veya veritabanı göçü yok.
- Doğrulama için ayrı PostgreSQL ortamında 373/373 test, tür kontrolü, lint ve üretim derlemesi
  geçti. Zil açılınca okundu bilgisi değiştiğinden depo testi öncesi izole demo verisi yenilendi.
  Veritabanısız derleme de geçti. Chrome'da 320, 375, 390, 640, 768, 1024, 1280 ve 1440 pikselde
  sigorta, yeni başvuru, düzeltme ve gönderilmiş başvuruda sayfa taşmadı. 375 pikselde dokunarak
  seçim, Excel bağlantısının görünmesi ve zil kontrol edildi. Normal Chrome profilinde yerel
  kurulum denetimi hata vermedi. Manifest ve iki ikon doğrulandı. Fiziksel telefona kurulmadı.
- Sıradaki iş 24 kullanıcıyla belirlenecek.

### 20.12.2026 · Codex (iş 22, komisyon bildirimleri)

- `src/lib/komisyon/bildirim.ts` ilgili bölümdeki her komisyon üyesine ayrı kayıt yazar.
  Bildirim asıl işlemle birlikte kaydedilir. Üye yoksa öğrenci işlemi devam eder.
  Mevcut bildirim zili ve okundu API'si kullanılır. Yeni göç, bağımlılık veya e-posta yok.
- `basvuru/gonderim.ts` ve `basvuru/staj-asamasi.ts` başvuru ve defter teslimini bildirir.
  Düzeltme sonrası gönderimin başlığı ayrıdır. Taslak ve staja başlama bildirim üretmez.
- `asistan/soru-yazici.ts` yalnızca kaydedilen aktarımlar için öğrencinin bölümünü kullanır.
  Aynı gruba katılan yeni soru bildirilir. Tekrarlanan aynı soru ve otomatik yanıt bildirilmez.
  Soru metni zile kopyalanmaz. `komisyon/sorular/page.tsx` ve `soru-ekrani.tsx` bağlantıdaki
  grubu seçer, yanıtlanmışsa arşivde açar. Başvuru ve defter bağlantıları inceleme sayfasına gider.
- Bölüm filtresi bildirim alıcılarına uygulanır. Mevcut soru grupları bölüm bazında ayrılmıyor.
- Doğrulama için altı yeni birim testi eklendi. Ayrı PostgreSQL'de iki üye bildirim aldı,
  diğer bölüm almadı. Eşzamanlı iki başvuru ve iki defter isteğinde birer işlem başarılı oldu,
  ikinci istekler 409 döndü. Aynı soru tekrarı, gruba ikinci öğrenci katılımı ve otomatik yanıt denendi.
- Chrome’da zil, soru grubu seçimi, defter bağlantısı ve üyelerin bağımsız okundu durumu doğrulandı.
- PostgreSQL ile 373/373 test geçti. Veritabanı olmadan 368 test geçti, 5 test atlandı.
  Tür kontrolü, lint, veritabanlı ve veritabanısız üretim derlemeleri geçti.
- Sırada kullanıcıyla belirlenecek iş 23 var.

### 20.12.2026 · Claude (iş 21: öğrenciye bildirim e-postası)

- Kullanıcı kararı: öğrenci bildirimleri e-postayla da gider (`KARARLAR.md` 24). Önce maliyeti
  sordu; yerelde Mailpit ücretsiz, yayında kurum SMTP'si ya da ücretsiz kotalı servis yeter dendi.
- `src/lib/eposta/bildirim-epostasi.ts` (saf, 3 test): konu "Staj Takip · <başlık>", gövdede
  ad, bildirim metni ve `UYGULAMA_ADRESI` + bağlantı (yalnızca göreli bağlantı; varsayılan
  `http://localhost:3000`, `.env.example`'a eklendi). `bildirim-gonderici.ts`: alıcıları
  veritabanından okur, her iletiyi ayrı dener, gidemeyeni kaydeder; `next/server` `after` ile
  yanıt gönderildikten sonra çalışır, yani SMTP kapalıysa karar bekletilmez ve geri alınmaz.
- Bağlanan yerler: komisyon kararı (`karar.ts`), sigorta gönderimi (öğrenci başına), komisyonun
  soru yanıtı. Yalnızca veritabanı işlemi bittikten sonra planlanır.
- **Bilinen sınır:** `after` en iyi çabadır; sunucu o an kapanırsa e-posta yeniden denenmez.
  Yayında gerekiyorsa giden kutusu tablosu + arka plan işi düşünülmeli.
- **Doğrulama:** tsc, lint, 367 test, iki derleme. Mailpit'te: Elif'in onay e-postası (gövde ve
  bağlantı doğru), 4 öğrencilik sigorta gönderiminde her öğrenciye ayrı e-posta, soru yanıtında
  soran öğrencilere e-posta. Sonra `npm run db:seed`; Mailpit'te deneme iletileri duruyor.

### 20.12.2026 · Claude (iş 20: bildirim zili ve veri taşıma)

- **Düzeltme:** önceki denemenin "kararlar `Bildirim` kaydı yazmıyor" bulgusu yanlıştı; komisyon
  kararı ve sigorta gönderimi zaten yazıyordu. Eksik olan zilin bunları göstermemesiydi.
- **20a · Zil:** `GET /api/bildirimler` (son 20 + okunmamış sayısı), `POST` hepsini okundu yapar
  (veritabanı yoksa bir şey yapmaz). `BildirimZili` istemci bileşeni (`SayfaBasligi` istemci
  sayfalarında da kullanıldığı için `fetch` ile okur); kırmızı nokta yalnızca okunmamış varken,
  açılınca okundu, açıkken yeniler vurgulu, bağlantılı bildirim ilgili sayfaya gider, Escape ve
  dışarı tıklama kapatır. `Bildirim` tipine `baglanti` eklendi.
- **20b · Sorular:** `src/lib/asistan/soru-kaydi.ts` (localStorage) silindi. Gruplama mantığı saf
  `soru-plani.ts`'e taşındı (5 test). `/api/asistan` yanıtı ürettiği istekte soruyu
  `soru-yazici.ts` ile veritabanına yazar (danışma kilidi `pg_advisory_xact_lock`, öğrenci
  bağlantısı korunur); aktarılan soru yazılamazsa öğrenciye "aktarıldı" denmez. Komisyonun
  yanıtı ve otomatik yanıt incelemesi `POST /api/sorular/[id]` ile sunucuda hesaplanır, yanıtlayan
  oturumdaki kullanıcıdır; yanıtta soran öğrencilere (tek kişiye yanıtta ilk sorana) "Sorunuz
  cevaplanmıştır" bildirimi yazılır. Veritabanı yoksa sorular kaydedilmez, komisyon yanıtı 503.
- **20c · Danışman:** göç `20261220210000_basvuru_not_girildi` (yalnızca boş olabilen
  `Basvuru.notGirildi` ekler, `npm run db:deploy` ile uygulandı). `POST /api/basvurular/[id]/not`
  `{ girildi }`, yalnızca DANISMAN ve TAMAMLANDI; işlem kaydı yazılır. Kural `not-plani.ts`
  (4 test). Sayfadaki "yalnızca bu tarayıcıda saklanır" notu kaldırıldı.
- **Doğrulama:** tsc, lint, 364 test, iki derleme geçti. Tarayıcıda: Elif'in zili (açılış,
  okundu, yenilemede kalıcı, 375px'e sığıyor); Elif'in sorusu komisyona aktarıldı, komisyon
  tarayıcı deposu boşken veritabanından gördü ve yanıtladı, Elif bildirim aldı, aynı soruya
  arşivden "Komisyon onaylı" yanıt geldi; danışman işareti ve geri alması yenilemede kalıcı.
- Not: Prisma göçünden sonra çalışan dev sunucusu eski istemciyi tutar; yeniden başlatılmalı.
  Deneme sonrası `npm run db:seed` çalıştırıldı.

### 20.12.2026 · Claude (iş 19: akışı tamamlama)

- **Staja başlama:** `POST /api/basvurular/[id]/staj` gövde `{ adim: "staj-baslat" }`,
  BUROYA_ILETILDI → STAJDA, yalnızca başvurunun sahibi öğrenci. Kullanıcı kararı (20.12.2026):
  başlangıç tarihi gelmemiş olsa da engellenmez; sayfada uyarı çıkar, işlem kaydına "Başlangıç
  tarihinden önce işaretlendi" notu düşer. Komisyon tarafında toplu işaretleme yapılmadı.
- **Defter teslimi:** aynı uç, `{ adim: "defter-teslim" }`, STAJDA ya da STAJ_SONU_DUZELTME →
  STAJ_SONU_INCELEME. Defterin son sürümü yüklenmiş ve düzeltme bekleyen hali yenilenmiş olmalı
  (400). Sicil fişi işyerince kapalı zarfla verildiği için aranmaz. Kural
  `src/lib/basvuru/staj-asamasi-plani.ts` (10 test), yazım `staj-asamasi.ts` (satır kilidi,
  işlem kaydı). Düğmeler defter sayfasında (`staj-adimi.tsx`); ana sayfa hero'su bu üç durumda
  defter sayfasına bağlantı veriyor.
- **Düzeltme gerekçesi:** başvuru sayfasında düzeltme istenen belgenin altında "Komisyon notu",
  "Düzeltilecek" etiketi ve "Düzeltme istendi" başlığı; ana sayfadaki "Komisyon kararı" adımı
  gerekçeyi belge adıyla gösteriyor. Sigorta adımı artık "Büroda"/"İletildi" diyor.
- **Doğrulama:** tsc, lint, 355 test, veritabanlı ve veritabanısız derleme geçti. Tarayıcıda
  veritabanına elle dokunmadan: Zeynep'te gerekçe iki sayfada görünüyor; Elif komisyon onayı →
  sigorta (Mailpit) → staja başladım → defter v1 teslim → komisyon defter düzeltmesi → öğrenci
  notu görüp v2 yükledi, teslim etti → komisyon onayı → Tamamlandı. Defter yüklenmeden ve
  düzeltme yenilenmeden teslim düğmesi kapalı. Sonra `npm run db:seed` ve dosyalar silindi.
- Sunucu kayıtlarında yalnızca bilinen dev uyarısı (`jetonDogrula` Date.now) var.

### 20.12.2026 · Claude (baştan sona deneme, kod değişmedi)
- Yerel PostgreSQL ve geliştirme sunucusuyla, sentetik Ece Aydın (başvurusuz) baştan sona götürüldü.
  Yeni firma ile taslak → önceden doldurulmuş EK-1 PDF → EK-1/EK-3/EK-2 yükleme → gönderme →
  komisyon düzeltme isteği → EK-1 v2 → yeniden gönderme → onay → sigorta (Mailpit'e e-posta ve
  Excel) → defter → staj sonu onayı → danışman listesi; ayrıca asistan sorusu aktarma ve yanıt.
- **Çalışanlar:** taslak ve yeni firma kaydı; EK-1 PDF değerleri (`Ek1Cikti`); EK-1 taramasında
  OCR 9 alanın 8'ini eşledi (iki satırlı iletişim "okunamadı"); ön kontrol; düzeltme/yeniden
  gönderme; onay; sigorta Excel'i (numara, ad, firma, tarihler, ücret, dönem) ve büro e-postası;
  defter yükleme (20 sayfa); staj sonu onayı → TAMAMLANDI; danışman listesi ve işaretleme.
- **Tıkanan iki yer:** BUROYA_ILETILDI → STAJDA ve STAJDA → STAJ_SONU_INCELEME geçişleri için
  arayüz/API yok. Deneme için iki geçiş veritabanında elle yapıldı.
- Diğer bulgular "Sıradaki işler" 19. maddede. Gerçek yüklemede 25 maddelik EK-1 denetimi
  çalışmıyor (dosya OpenAI'ye gitmez); komisyon her belge için "Yüklenen belgeyi incele" görür,
  OCR karşılaştırması yardımcıdır.
- Temizlik: `npm run db:seed`, `.staj-dosyalari/` ve tarayıcı localStorage silindi. Mailpit'te
  denemenin sigorta e-postası duruyor.

### 20.12.2026 · Claude (iş 17: mobilde kenar menüsü ve çıkış)
- Önce yerel klasör GitHub'la eşlendi: Codex'in iş 13–16 commit'leri çekildi, `npm ci`,
  `npm run db:deploy` (`20261220190000_ek1_tarama_karsilastirma`) ve kullanıcı onayıyla
  `npm run db:seed` (Ece Aydın hesabı veritabanında yoktu, `prisma-depo.db.test` bu yüzden düşüyordu).
- **Yeni:** `src/components/layout/mobil-kabuk.tsx` (istemci). Kenar menüsü tek kopyadır; menü,
  sayaçlar ve kullanıcı kartı hâlâ sunucuda çizilip `kenar` olarak verilir (`uygulama-kabugu.tsx`).
  lg ve üstünde yerleşim aynı (240px, yapışkan). lg altında üst çubuk (menü düğmesi + logo) çıkar;
  menü soldan çekmece olarak açılır, arka plan karartılır, `main` ve üst çubuk `inert` olur, sayfa
  kaydırması kilitlenir.
- Kapanma: menüdeki bir bağlantıya tıklama (usePathname kullanılmadı, kabuk Suspense dışında),
  Escape, karartıya dokunma, kapatma düğmesi ve ekran lg genişliğine çıkınca. Açılınca odak kapatma
  düğmesine gider, kapanınca menü düğmesine döner (`flushSync`: düğme önce inert'ten çıkmalı).
- Çıkış düz form olarak kaldı (önceki kullanıcının ekranı bellekte kalmaz).
- **Doğrulama:** 345 test (veritabanıyla), tsc, lint, veritabanıyla ve veritabanısız build temiz.
  Tarayıcıda 375px'te Ece (başvurusuz), komisyon (sayaçlar) ve danışman: menü açma, gezinme ve
  etkin öğe, Escape ile kapanma ve odak dönüşü, karartıyla kapanma, çıkış; açıkken 1280px'e
  geçince kapanma ve masaüstü yerleşimin değişmediği. Hidrasyon hatası yok.
- **Not (önceden var, bu işle ilgisiz):** Geliştirme sunucusunda bir sayfa ilk kez derlenince
  konsolda `jetonDogrula`'daki `Date.now()` için "blocking-prerender-current-time" uyarısı çıkıyor
  (Next araç çubuğunda "1 Issue"). Değişiklik geri alınmışken de görüldü; sayfa yenilenince
  tekrarlamıyor, üretim derlemesi geçiyor. İstenirse ayrıca ele alınabilir.

### 20.12.2026 · Codex (asistan ve EK-1 varsayılan modeli)
- Asistan ve sentetik EK-1 denetçisinin ortak varsayılanı `gpt-6-luna` oldu.
  İsteğe bağlı `OPENAI_MODEL` ayarı farklı model seçmek için kullanılabilir.
- 345 test, lint ve üretim derlemesi geçti. `OPENAI_MODEL` tanımlanmadan
  öğrenci oturumunda kaynaklı asistan yanıtı ve komisyon oturumunda S03 PDF
  denetimi canlı doğrulandı. S03'te beklenen 7, 8 ve 19. maddeler yanlış bulundu.

### 20.12.2026 · Codex (iş 16: canlı OpenAI ölçümü)
- 50 sentetik soru ve S00, S03, S08 için tekrarlanabilir ölçüm scripti eklendi.
  Kaynak, yanıt, haklı aktarım ve EK-1 madde sonuçları ayrı ölçülür.
- `gpt-6-luna` ile 45/45 API isteği başarılı. Doğru yanıt 26/37, doğru kaynak
  23/36, beklenen haklı aktarma 7/10, yapılan aktarmalarda haklı sonuç 7/11,
  kapsam dışı 3/3. EK-1 için 75/75 karar sahte denetçinin sentetik referansıyla
  eşleşti. Denenen modeller ve soru bazında ayrıntılar [ölçüm dosyasında](OPENAI_OLCUMU.md).
- O sırada varsayılan olan `gpt-6.1-terra` bu projede `model_not_found` döndürdü. Ölçüm
  komutuna `OPENAI_MODEL=gpt-6-luna` verildi. Yerel koşu, 345 test, lint ve
  üretim derlemesi geçti.

### 20.12.2026 · Codex (iş 15: ilk başvuru ekranı)
- Başvurusu olmayan öğrenci ana sayfadan doğrudan ilk başvurusunu başlatabilir
  veya asistanın tarih ayarlayıcısını kullanabilir. Defter ekranı başvuruya
  yönlendirir. Asistan ve menü başvuru olmadan da açılır.
- İlk başvuru formu ve EK-1 PDF, oturumdaki öğrencinin profilini başvuru
  geçmişinden bağımsız okur. İlk taslak mevcut kayıt akışıyla oluşturulur.
  Veritabanısız demoda ekranlar ve PDF indirme çalışır. Taslak kaydı PostgreSQL gerektirir.
- Sentetik Ece Aydın hesabının başlangıçta başvurusu yoktur. PostgreSQL ile bu
  hesabı denemek için temiz bir demo veritabanına seed uygulanabilir. Mevcut
  kayıtları sıfırlayan seed yalnızca demo ortamında çalıştırılır.
- **Doğrulama:** İzole PostgreSQL ile 341 test, lint ve üretim derlemesi geçti.
  Tarayıcıda Ece ile başvurusuz ana sayfa, defter, asistan, tarih aktarımı,
  taslak açmadan EK-1 indirme ve ilk taslak kaydından sonra belge yükleme
  alanlarının açılması doğrulandı. Veritabanısız demo ve PDF indirme de denendi.

### 20.12.2026 · Codex (iş 14: imzalı EK-1 taramasının karşılaştırılması)
- PostgreSQL bağlıyken yeni PDF'ye yalnızca rastgele form kimliğini taşıyan bir QR
  basılır. Basılan değerler `Ek1Cikti` kaydında tutulur. Taslak açılmadan indirildiyse
  kayıt öğrenci ve döneme aittir, ilk eşleşen yüklemede başvuruya bağlanır.
  Eski PDF'ler ve elle doldurulmuş formlar komisyonun el ile incelemesine açıktır.
- EK-1 yüklemesi tek sayfalı PDF'yi ayrı bir Node sürecinde görüntüye çevirir.
  QR konumu sayfayı hizalamaya yardım eder. Tesseract, yerel Türkçe modeliyle
  sadece basılı kutuları okur. Dosya veya okunan bilgiler dış servise gönderilmez.
  Kod veya kutu okunamadığında, tarama çok sayfalıysa ya da okuma başarısızsa
  dosya kaydedilir ve ilgili alanlar elle doğrulanır.
- Sonuç `BelgeSurumu.ek1Karsilastirma` alanında saklanır ve komisyon PDF
  görüntüleyicisinde seçilen sürüme ait sonuç görünür. Olası OCR karışıklıkları
  okunamadı olarak gösterilir. İmza, kaşe ve elle doldurulan alanlar komisyonda
  incelenir. OCR başvuruyu ya da belgeyi kendiliğinden onaylamaz.
- Kurulum için `npm ci` ve `npm run db:deploy`. Yerel dil modeli npm paketiyle
  kurulur ve çalışırken ağ bağlantısına ihtiyaç duymaz.
- **Doğrulama:** İzole PostgreSQL ile 340 test, lint ve üretim derlemesi geçti.
  Tarayıcıda görüntü tabanlı sentetik tarama, döndürülmüş taramada değişen
  bitiş tarihi, komisyon PDF'sinde sürüm seçimi, başka öğrenciye ait form kodu
  ve eski kodsuz PDF doğrulandı.

### 20.12.2026 · Codex (iş 13: önceden doldurulmuş EK-1 PDF'i)
- Başvuru ekranındaki “EK-1 PDF indir” düğmesi taslağı kaydetmeden çalışır. Öğrenci
  numarası, ad soyad, e-posta ve telefon oturumdaki öğrencinin profilinden gelir.
  Firma, başlangıç, cumartesi ve ücret formdan gelir. Düzeltmede kayıtlı firma kullanılır.
  Bitiş sunucuda `bitisTarihiBul` ile tatiller düşülerek hesaplanır.
- Tek sayfalık PDF, depodaki resmî KDYS.FR.0400 Word formundan türetildi. Noktalı
  bölüm başlığı Bilgisayar Mühendisliği olarak dolduruldu. Şablon ve Türkçe Noto Sans
  yazı tipi lisansıyla `src/lib/ek1-pdf/` altında. PDF oturuma özel üretilir,
  depoya veya veritabanına kaydedilmez.
- Profilde bulunmayan kimlik, uyruk ve doğum tarihi, geçmiş staj, diğer firma
  bilgileri ve imza/kaşe alanları elle tamamlanır. Öğrenci kendi formunu da
  yükleyebilir. İmzalı taramada basılan alanların karşılaştırması iş 14'te eklendi.
- **Doğrulama:** İzole PostgreSQL ile 338 test, lint ve üretim derlemesi geçti.
  Tarayıcıda Selin ile taslak açmadan PDF indirildi, tatil ve cumartesi seçimi
  doğrulandı, elle doldurulan forma geçildi. Çıktı metin ve sayfa yerleşimi
  üzerinden kontrol edildi.

### 20.12.2026 · Claude (iş 12: yeni başvuru ve taslak kaydı)
- **Taslak yalnızca öğrencinindir:** `okuma.ts`'te `basvurulariOku`, `basvuruOku` ve
  `firmaGruplariOku` TASLAK'ı dışarıda bırakır (komisyon, danışman, sigorta, firma ekranları,
  sayaçlar, karar ve firma kaydı). Öğrenci ekranları `ogrencininBasvurulari` /
  `kullanicininBasvurulari` ile taslak dahil okur. Depolar değişmedi.
- **Yeni başvuru:** VARSAYIM (belgelerde yok): öğrencinin bütün önceki başvuruları TAMAMLANDI
  ise `DEMO_DONEM` için yeni başvuru açılır; yoksa süren stajı (ör. Deniz'in defteri) ekranlardan
  kaybolurdu. Ana sayfada "… stajı için yeni başvuru başlat" bağlantısı, formda boş başvuru.
  Kayıt firma ve tarih olmadan tutulamadığından ilk "Taslağı kaydet" kaydı oluşturur (firma adı
  ve geçerli başlangıç gerekli); belge yükleme ondan sonra açılır. Öğrencinin satırı kilitlenir:
  aynı anda üç istekte 1×201, 2×409.
- **Firma:** Firma gruplarıyla aynı ad anahtarıyla (büyük/küçük harf, noktalama) kayıtlı firma
  aranır; yoksa şehirle yeni `Firma` açılır (şehir yoksa 400). Taslakta firma değişince eski
  kayıt başvurusu, notu, onayı kalmadıysa silinir. Firma yalnızca taslakta değişir; gönderilmiş
  başvuruda salt okunur. Gönderirken taslak önce kaydedilir, ekrandaki firma kaybolmaz.
- **Taslak kaydı:** Yalnızca biçim denetimi (kurallar gönderirken). Bitiş sistemce hesaplanır;
  kendi formunda elle girilen kullanılır, form açılırken bitiş hesaptan farklıysa "kendi formum"
  seçili gelir. Gönderilmiş başvuru taslak olarak kaydedilemez (409).
- **Demo hesap:** Giriş ekranına Selin Güler (o8) eklendi; tek stajı (2026) tamamlandığı için
  yeni başvuru akışı onunla denenir.
- **Doğrulama:** 334 test (16 yeni), tsc, lint, build veritabanıyla ve veritabanısız. Üretim
  derlemesinde Selin ile: boş formda kaydetme "Firma adını yaz."; yeni firmayla (şehirli) taslak
  açıldı, yükleme alanları geldi; ana sayfa, defter ve asistan taslakla açıldı; firmayı "kuzey
  yazılım aş" yapınca Kuzey Yazılım'a bağlandı, boşta kalan yeni firma silindi; taslak
  komisyon, firma, sigorta ve danışman sayfalarında yoktu, doğrudan bağlantısı 404. EK-1 ve
  EK-3 yüklenip gönderildi; kuyrukta ve Kuzey Yazılım firma sayfasında göründü. Şehirsiz yeni
  firma 400, ikinci yeni başvuru 409, başkasının başvurusu 404, tamamlanmış başvuruya taslak
  409, oturumsuz 401, başka site 403. Sonra seed ile demo veri geri yüklendi, dosyalar silindi.

### 20.12.2026 · Claude (iş 11: "Komisyona gönder" gerçek akışta)
- **Ön kontrol tek yerde:** Formdaki "siz yazdıkça" kontrolü `basvuruOnKontrolu` işlevine
  taşındı; sunucu göndermeden önce aynısını yeniden hesaplar (istemcinin "gönderilebilir"ine
  güvenilmez). "Bugün" iki tarafta da `DEMO_BUGUN`. Yeni kural: düzeltmede kalan belge (yeni
  sürüm yüklenmemiş) ENGEL.
- **Ne yazılır:** Gönderim yalnızca durumu değiştirmez; öğrencinin ekranda gördüğü başlangıç,
  sistemin hesapladığı bitiş (kendi formunda elle girilen), ücret, cumartesi ve uyarı varsa
  açıklama tek işlemde yazılır, işlem kaydı düşer. Yalnızca TASLAK ve DUZELTME_BEKLIYOR
  gönderilebilir (`gecisYap`); satır kilitli, ikinci gönderim 409. Yalnızca kendi başvurusu (404).
- **Şema:** `Basvuru.cumartesi` (boş olabilir; boşsa EK-1'deki değer). Geçiş
  `20261220170000_basvuru_cumartesi` yalnızca sütun ekler. Başvuru formu ve asistan bağlamı bunu
  önce okur.
- **Ekran:** Canlıda gönderilmiş başvuruda form yerine durum, kayıtlı tarihler ve "Özete dön"
  görünür; 409'da sayfa kendini yeniler. Firma adı canlıda salt okunur (bkz. Sıradaki işler).
  Veritabanısız demoda eski "(demo)" akışı sürüyor.
- **Doğrulama:** 318 test (13 yeni), tsc, lint, build veritabanıyla ve veritabanısız. Üretim
  derlemesinde Zeynep (b-1044): EK-1 düzeltilmeden düğme kapalı ve sunucu 400; sentetik PDF
  v2 yüklenince açıklamayla gönderildi (bitiş 21 → 29 Temmuz, sistem hesabı). Düğme ve iki
  paralel istek: 1×200, 2×409, tek işlem kaydı. Komisyon kuyruğunda yeni tarihler, v2 ve
  öğrenci notuyla göründü, onaylandı. Başkasının başvurusu 404, bozuk gövde 400, oturumsuz 401,
  başka site 403, komisyon hesabı 403. Seed'de TASLAK başvuru yok; o yol yalnızca birim
  testiyle denendi. Sonra seed ile demo veri geri yüklendi, yüklenen dosya silindi.

### 20.12.2026 · Claude (iş 10: firma notları ve onayları veritabanında)
- **Neden:** Karar 18 ve UYGULAMA_PLANI 3.4/5'te var; Codex ekranı yapmış ama kaydı tarayıcıda
  tutuyordu (başka komisyon üyesi görmüyor, sunucu doğrulayamıyordu). Kullanıcı onayıyla taşındı.
- **Şema:** `FirmaNotu` (metin, yazan, tarih) ve `FirmaOnayi` (madde, değer, onaylayan, tarih;
  firma+madde tekil). Geçiş `20261220150000_firma_notlari_onaylari` yalnızca tablo ekler. Seed
  firmaları silerken bunlar da silinir (cascade).
- **Firma grubu:** Ekrandaki grup (ad/şehir, telefon/e-posta eşleşmesiyle birleşmiş) birden çok
  `Firma` kaydını kapsayabilir. Sunucu grubu istemcinin verdiği kimlikle değil, başvurulardan
  yeniden hesaplar; onay gruptaki her kayda yazılır, okumada grup birleşik okunur (aynı maddede
  son onay geçerli, notlar en yenisi üstte). Yalnızca komisyonun bölümünde başvurusu olan firmalar.
- **Denetim:** Onay yalnızca md. 5–10, 15–18 ve yalnızca bu firmanın formlarında geçen bir değer
  için (409); kaşe (md. 19) onaylanmaz. Not 1–500 karakter.
- **Karar kaydına etkisi:** İnceleme ekranı firma onayıyla eşleşen maddeleri artık "sayılır"
  diye göndermiyor; sunucu kilit altında firma onaylarını kendisi okur, eşleşen belirsiz EK-1
  maddesini "Firmanın onaylı bilgisiyle eşleşti." diye kabul eder (iş 9'daki açık kapandı).
  Komisyonun açık kararı firma onayından önce gelir.
- **Veritabanısız:** Notlar ve onaylar eski tarayıcı kaydıyla çalışır. Tarayıcıda Codex'ten
  kalmış eski kayıtlar veritabanına aktarılmadı (sentetik deneme verisi).
- **Doğrulama:** 305 test (19 yeni), tsc, lint; build veritabanıyla ve veritabanısız. Üretim
  derlemesinde tarayıcıda: Kuzey Yazılım'da çalışan sayısı "50'den fazla" ve tutarlı alanlar
  onaylandı (veritabanında 9 onay, ekranda "Onaylı"); not yazan ve tarihle kaydedildi;
  tarayıcıya hiçbir şey yazılmadı; Kerem'in incelemesinde md. 9 sorulmadı, yalnızca md. 26 için
  karar verilip onaylandı ve sunucu md. 9'u firma onayıyla kabul etti. Formda olmayan değer
  (409), kaşe (400), olmayan firma (404), boş ve uzun not (400), oturumsuz (401), başka site
  (403). Sonra seed ile demo veri geri yüklendi.

### 20.12.2026 · Claude (iş 9: komisyon kararları veritabanında)
- **Yapılanlar:** İnceleme ekranında "Onayla" ve "Düzeltmeye gönder" artık
  `POST /api/basvurular/[id]/karar`'a gidiyor. Tek işlemde yazılanlar:
  - Madde kararları: sayılır → TAMAM, sayılmaz ve öğrenciye sor → EKSIK; hepsi `kaynak: INSAN`
    (karar 4) ve kısa açıklamayla.
  - Onayda yüklenmiş belgeler KABUL; düzeltmede gerekçe yalnızca geri çevrilen maddelerin
    belgelerine yazılır ve o belgeler DUZELTME olur. Madde seçilmeden yazılan gerekçe, kabul
    edilmemiş yüklü belgelere gider.
  - Başvuru durumu (`GONDERILDI` ise önce "İncelemeye alındı" kaydı), işlem kaydı
    ("Onaylandı", "Düzeltmeye gönderildi", staj sonunda "Danışman listesine aktarıldı" ya da
    "Defter düzeltmesi istendi"; dönem istatistiği ilk ikisini sayar), öğrenciye bildirim.
- **Sunucu istemciye güvenmez:** Kararın etkisi `karar-plani.ts`'de saf bir işlevle hesaplanır
  (veritabanısız testli). Kural: karar yalnızca GONDERILDI, INCELENIYOR, STAJ_SONU_INCELEME'de;
  onay için sistemin geçmediği her maddeye "sayılır" kararı gerekir; gerekçe 5–2000 karakter;
  karar yalnızca komisyonun kendi bölümündeki başvuruya. Başvuru satırı kilitlenir: iki üye aynı
  anda karar verirse ikincisi 409 alır.
- **Firma onayları:** Codex'in tarayıcıda tuttuğu firma onaylarıyla eşleşen maddeler ekranda
  sorulmuyordu; kayıtta "sayılır" olarak gönderiliyor (komisyonun önceki kararı). Firma onayları
  hâlâ tarayıcıda; veritabanına taşınınca bu da sunucuda denetlenmeli.
- **Veritabanısız:** Ekran eski demo davranışıyla çalışır (karar yalnızca ekranda).
- **Doğrulama:** 286 test (17 yeni: plan ve istek denetimi), tsc, lint; build veritabanıyla ve
  veritabanısız. Üretim derlemesinde tarayıcıda: Mert'in başvurusu madde kararıyla onaylandı,
  Elif'inki klavyeyle madde kararları (1/2/3) ve hazır gerekçeyle düzeltmeye gönderildi;
  veritabanında durum, belge, madde, işlem kaydı ve bildirimler doğru; menü sayaçları güncellendi;
  Elif kendi ekranında "Düzeltme istendi" ve "2 madde düzeltilecek" gördü. Aynı anda 3 karar
  (1 kayıt, 2×409), eksik kararla onay (400), olmayan başvuru (404), oturumsuz (401), başka site
  (403), öğrenci hesabı (403). Sonra seed ile demo veri geri yüklendi.
- **Açık:** Öğrenciye e-posta gitmiyor (yalnızca uygulama içi bildirim); istenirse Mailpit
  altyapısı hazır. Kararı geri alma yok (işlem kaydı silinmez kuralıyla uyumlu).

### 20.12.2026 · Claude (iş 8d: sigorta Excel'i ve e-posta)
- **Yapılanlar:** Sigorta ekranında kaydırarak gönderim artık gerçek: seçili onaylı öğrencilerin
  Excel'i (`sigorta_GGGG-AA-GG.xlsx`) üretilip `.staj-dosyalari/`'na saklanıyor ve staj bürosu
  adresine (bölüm ayarlarından; demo `staj-burosu@ornek.edu.tr`) ekli e-postayla Mailpit'e
  gidiyor. Başarılıysa başvurular "Büroya iletildi" oluyor, işlem kaydı ve öğrenci bildirimi
  yazılıyor, liste ve menü sayacı tazeleniyor. Dosya adına tıklayınca Excel göndermeden indirilir.
- **Aynı öğrenci iki kez gitmesin:** Başvurular satır kilidiyle (`FOR UPDATE`) gönderime ayrılır;
  bunun için `GonderimDurumu`'na `GONDERILIYOR` eklendi (geçiş `20261220120000_gonderim_suruyor`,
  yalnızca enum değeri ekler). E-posta gidemezse gönderim "Hata" olur, öğrenciler yeniden
  gönderilebilir. Sunucu yolda çökerse ayrılmış öğrenciler 10 dakika sonra yeniden gönderilebilir.
  Bilinen sınır: e-posta gidip veritabanı yazımı ondan hemen sonra çökerse aynı liste ikinci kez
  gidebilir (çok dar pencere).
- **Excel sütunları:** Sıra, öğrenci no (metin, baştaki sıfır korunur), ad, soyad, firma,
  başlangıç ve bitiş (gerçek tarih), ücretli, dönem; altta özet satırı. TC kimlik no yok (sistemde
  tutulmuyor). VARSAYIM: büronun kendi şablonu gelince sütunlar ona göre düzenlenecek.
- **Veritabanısız:** Ekran eski tarayıcı içi demo davranışıyla çalışır; API 503 döner.
- **Küçük ekler:** Toast'a hata görünümü (`hata: true`); `simdiYerel()` (Türkiye saati, saat
  dilimsiz değer). Dosya adı işlevi `src/lib/sigorta/dosya-adi.ts`'de (exceljs istemci paketine
  girmesin).
- **Doğrulama:** 269 test (Excel'i geri okuyarak, SMTP yerel denetimi, girdi denetimi), tsc,
  lint; build veritabanıyla ve veritabanısız. Üretim derlemesinde, Mailpit yerine taslak
  klasöründe yazılan küçük bir yerel SMTP alıcısıyla: 2 öğrencinin gönderimi (e-posta, ek Excel'in
  içeriği, veritabanı kayıtları, bildirimler), aynı öğrenciyi yeniden gönderme (409), SMTP
  kapalıyken hata ve yeniden gönderim, aynı anda 3 istek (1 gönderim, 2×409, tek e-posta),
  oturumsuz (401), başka site (403) ve öğrenci hesabı (403). Testten sonra seed ile demo veri
  geri yüklendi, testin ürettiği Excel dosyaları silindi.
- **Mailpit ile deneme (aynı gün):** Kullanıcı onayıyla Mailpit v1.35.1 kuruldu (yukarıdaki
  "E-posta" bölümü). Arayüzden 1 öğrencinin gönderimi Mailpit gelen kutusuna Excel ekiyle düştü.
  Sonra seed ile demo veri geri yüklendi, testin Excel dosyası silindi.

### 20.12.2026 · Codex (iş 8c: dosya yükleme ve PDF görüntüleyici)
- Öğrenci kendi başvurusuna, başvurunun aşaması izin verdiğinde, EK-1/EK-2 PDF, EK-3
  XLSX ve staj defteri PDF yükleyebilir. Sicil fişi kapalı zarfla teslim edilir.
  Yükleme akışını denemek için düzeltme bekleyen demo öğrenci Zeynep Arslan ile giriş yapılabilir.
- İçerik ve boyut doğrulanır. Dosyalar Git dışında `.staj-dosyalari/` dizininde saklanır.
  PostgreSQL yükleme geçmişini ve dosya özetini tutar. Eşzamanlı yüklemeler ayrı sürümler alır
  ve önceki sürümler korunur. Komisyon kendi bölümünün taslak dışındaki PDF'lerini önizleyebilir
  ve sürüm seçebilir. XLSX indirilir. Dosya bağlantıları her istekte oturumu ve yetkiyi denetler.
- Yüklenen EK-1 elle incelemeye düşer. Gerçek yüklemeler OpenAI denetçisine bağlanmadı.
  Yükleme işleyicisi `revalidateTag("basvurular", { expire: 0 })` ile başvuru önbelleğini yeniler.
  Komisyona gönderme düğmesi hâlâ demo akışındadır.
- **Doğrulama:** İzole PostgreSQL ile 253 test, lint ve üretim derlemesi. Tarayıcıda sentetik
  dosyalarla yeniden yükleme, paralel sürümler, yetki sınırları, Excel indirme, komisyon PDF
  önizlemesi ve defter yükleme doğrulandı.
- **Sıradaki iş:** 8d, Excel çıktısı ve Mailpit üzerinden geliştirme e-postası.

### 20.12.2026 · Claude (iş 8b-2: ekranlar veri deposundan okuyor)
- **Yapılanlar:** Ekranlar `mock-data` yerine `src/lib/veri/okuma.ts`'deki işlevlerden okuyor
  (komisyon kuyrukları, inceleme, firmalar, sigorta, sorular, danışman, menü sayaçları).
  Bunlar `'use cache'` + `cacheLife("minutes")` + `cacheTag` ile önbellekli: sayfalar statik
  iskeletle çiziliyor, veritabanı her istekte sorgulanmıyor. Etiketler `basvurular`, `sorular`,
  `sigorta`; 8c'de veri değiştiren işlemler bunları `updateTag` ile tazelemeli.
- **Öğrenci:** `ogrencininBasvurusu()` oturumdaki öğrencinin son başvurusunu verir (Suspense
  içinde, istek anında). Ana sayfa, başvuru, defter, asistan sayfası, yüzen asistan ve
  `/api/asistan`'ın kişisel tarih hesapları bu başvurudan. VARSAYIM: başvurusu olmayan öğrenci
  için ekran yok, 404 verir (10 demo öğrencinin hepsinin başvurusu var).
- **Çıkış düzeltmesi:** Sunucu eylemiyle çıkışta Next önceki panelin ekranını gizli olarak
  sayfada tutuyordu (ortak bilgisayarda önceki kullanıcının verisi DOM'da kalıyordu). Çıkış artık
  düz form ile `POST /cikis`: çerezi siler, sayfa baştan yüklenir. Başka siteden gelen istek 403.
- **Mock-data'da kalanlar:** yalnızca `DEMO_BUGUN`, `DEMO_DONEM` ve firma sorun bildirimleri
  (sabit demo ayarları; Codex'in tarayıcıda tuttuğu firma notları/onayları da hâlâ tarayıcıda).
- **Doğrulama:** 248 test, tsc, lint temiz; build hem veritabanıyla hem `DATABASE_URL` boşken
  geçiyor. Üretim derlemesinde tarayıcıda: veritabanında bir soyadı geçici değiştirilip öğrenci
  kartı, başvuru formu ve dosya adlarında görüldü (sonra seed ile geri alındı); asistan API kişisel
  yanıtı, komisyon 9 sayfa ve menü sayaçları, danışman listesi, çıkışta eski ekranın kalmadığı.
- **Nerede kalındı:** Sıradaki 8c (dosya yükleme ve PDF görüntüleyici).

### 20.12.2026 · Claude (iş 8b-1: giriş ve rol denetimi)
- **Yapılanlar:** Giriş ekranı demo hesaplarla oturum açıyor (Elif Kaya, Doç. Dr. H. Güneş,
  Dr. Öğr. Üyesi A. Demir). Oturum: imzalı, 8 saatlik, httpOnly çerez (HMAC-SHA256, Web Crypto);
  sunucuda oturum tablosu yok, çıkış çerezi siler. `src/proxy.ts` (Next 16'da middleware'in yeni
  adı) oturumsuz isteği girişe, başka rolün paneline gideni kendi paneline yollar. Kenar
  menüsündeki kullanıcı kartı oturumdan geliyor, "Rol değiştir" yerine "Çıkış yap" var.
  `/api/ek1-denetim` yalnızca komisyon, `/api/asistan` yalnızca öğrenci oturumuyla çalışıyor.
- **Ortak demo kullanıcıları:** `src/lib/veri/demo-kullanicilar.ts` (seed ve sahte depo aynı
  listeyi kullanır); `VeriDeposu.kullanici(id)` eklendi.
- **Sır:** `OTURUM_SIRRI` `.env.local`'de; yoksa yalnızca yerel demo için sabit yedek. Demo
  girişte herkes her hesaba girebildiği için bu bir açık değil; gerçek girişte zorunlu olmalı.
- **Doğrulama:** 246 test (jeton, API rol denetimi, veritabanıyla kullanıcı eşleşmesi), tsc,
  lint, build temiz. Üretim derlemesinde tarayıcıda: oturumsuz yönlendirme, komisyon ve öğrenci
  girişi, rol dışı panele erişim, API rol denetimi, çıkış.
- **Açık:** Mobil görünümde kenar menüsü gizli olduğu için çıkış düğmesi de görünmüyor (önceki
  "Rol değiştir" de öyleydi; iş 17'de çözüldü). Danışmanın yalnızca kendi öğrencilerini görmesi kuruma soruluyor;
  şimdilik hepsini görüyor. Büro rolünün ekranı yok, girişte listelenmiyor.

### 20.12.2026 · Claude (iş 8a: veritabanı katmanı)
- **Kararlar (kullanıcı):** Yerel PostgreSQL'de ayrı `staj_takip` veritabanı; giriş için demo
  hesaplar + sunucu oturumu.
- **Yapılanlar:** Prisma 7.10.1 (`prisma-client` üreteci, `@prisma/adapter-pg`, `prisma.config.ts`).
  Şema İş 5–7'ye göre güncellendi: `Firma`, `Basvuru.ek1`, belge durumu ve değişiklikleri,
  kontrol maddelerinin sırası ve kodu, `SoruGrubu`/`OgrenciSorusu` (aktarma nedeni ve yanıt
  durumu sütun, ayrıntılar JSON), `IslemKaydi.yapan` ve listede olmayan eski kararlar.
  İlk geçiş şemadan üretildi (`20261220000000_baslangic`).
- **Veri deposu:** `src/lib/veri/` — ekranların kullanacağı tek arayüz. Adres yoksa sahte depo.
  Seed `mock-data.ts`'i olduğu gibi yazar; salt okunur bir veritabanı testi, Prisma deposunun
  verdiğinin demo veriyle birebir aynı olduğunu denetler (adres yoksa atlanır).
- **Doğrulama:** Veritabanısız 228 test, tsc, lint, build temiz. Gerçek veritabanında
  `db:deploy` + `db:seed` çalıştı (10 başvuru, 10 öğrenci, 7 firma, 8 soru grubu); 4 veritabanı
  testiyle birlikte 232/232 geçti: Prisma deposu demo veriyle birebir aynı veriyi veriyor.
- **Sonraki adımlar için notlar:**
  - Ekranlar `veriDeposu()`'na 8b'de geçecek. Veritabanından okuyan ○ sayfalar çalışma anı
    verisi olur; Cache Components gereği `<Suspense>` gerekir (önce `node_modules/next/dist/docs/`).
  - Firma notları ve alan onayları (Codex) hâlâ tarayıcıda; veritabanına taşınacak.
  - 8c: yükleme klasörü `.gitignore`'da olmalı (KVKK). Yüklenen gerçek dosyalar OpenAI
    denetçisine gitmez; `/api/ek1-denetim`'in "yalnızca sentetik kod" ve localhost korumaları
    giriş eklendi diye gevşetilmez (kullanıcı kararı gerekir).
  - 8d: e-posta yalnızca Mailpit'e; gerçek adrese izinsiz gönderim yok. Excel sütunları kuruma
    sorulacak (şablon yok), varsayım olarak işaretlenecek.

### 19.12.2026 · Claude (iş 7: EK-1 denetçisi, Codex'ten devralındı)
- **Ne oldu:** Codex iş 7'yi kendi kopyasında (`Documents\Codex\...\staj-takip`) yazıp commit
  etmeden bırakmıştı. Değişiklikler yama olarak alınıp buraya uygulandı; kod dosyaları birebir,
  PDF'ler doğrudan kopyalandı ve bayt bayt karşılaştırıldı. Codex'in kopyasına dokunulmadı.
- **Codex'in yazdıkları:** `src/lib/denetci/` (ortak arayüz, sahte ve OpenAI denetçisi),
  `src/lib/sunucu/`, `/api/ek1-denetim`, `/komisyon/ek1-denetim` ekranı, 3 sentetik PDF
  (`public/sentetik-ek1/`), `MaddeKarari.okunamadi`, inceleme ekranına bağlantı.
- **Düzeltilen hata:** API, gövdesiz istek kontrolünde `request.body`'ye bakıyordu. Next.js boş
  POST'ta da bu akışı dolu verdiği için ekrandaki her denetim 400 hatası veriyordu. Kontrol artık
  başlıklara bakıyor (`govdeVar`).
- **Eklenenler:** `vitest.config.mts` (`@/` yolları testlerde de çözülsün). 40 yeni test:
  sahte denetçinin 13 örnekte kural sonuçları, okunamayan/boş alan ayrımı, model çıktısının
  çözülmesi ve reddedilmesi, OpenAI isteğinde yalnızca sentetik PDF'in gitmesi (SDK sahte),
  API'nin reddettiği istekler. Gövde testi eski kodla düşüyor, düzeltmeyle geçiyor.
- **Doğrulama:** 222/222 test, tsc, lint ve build temiz. Üretim derlemesinde tarayıcıda S03
  sahte denetimi (7, 8, 19 yanlış) ve anahtarsız OpenAI uyarısı denendi.
- **Açık:** OpenAI denetçisi canlı anahtarla hiç çalıştırılmadı. `.env.local`'e anahtar
  konunca S00, S03, S08 PDF'leriyle sonuçlar sahte denetçiyle karşılaştırılmalı.
- **Sıradaki iş:** İş 8 (veritabanı, giriş ve yetkiler, dosya yükleme, Excel ve e-posta).

### 19.12.2026 · Codex (OpenAI yanıtlayıcısı)
- **Yapılanlar:** Öğrenci sohbetleri deterministik hesap, onaylı arşiv ve sunucu tarafındaki OpenAI
  kaynak seçimini kullanıyor. Kaynak metinleriyle eşleşmeyen alıntılar eleniyor. Doğrulanamayan
  sorular komisyon kuyruğuna, kaynaklı otomatik yanıtlar Kontrol sekmesine geliyor.
- **Dosyalar:** `src/app/api/asistan/`, `src/lib/asistan/`, öğrenci sohbetleri, komisyon soruları,
  menü sayacı, bağımlılık kilidi ve README.
- **Doğrulama:** 182/182 test, lint ve üretim derlemesi geçti. API taşıma katmanı sahte HTTP
  yanıtlarıyla, öğrenci ve komisyon akışı Chrome'da denendi. Canlı API anahtarı bu oturumda yoktu.
- **Sıradaki iş:** EK-1 denetçisinin ortak arayüzünü ve uygulamalarını geliştir (iş 7).

### 19.12.2026 · Codex (danışman ekranı)
- **Yapılanlar:** Danışman ekranı K tasarımına geçti. Komisyonun tamamladığı stajlar listeleniyor.
  OBS'de notu girilen öğrenci işaretlenebiliyor ve işaret geri alınabiliyor.
- **Dosyalar:** `src/app/danisman/page.tsx`, `src/app/danisman/not-takibi.tsx` ve README.
- **Doğrulama:** 175/175 test, lint ve üretim derlemesi geçti. Chrome'da giriş, işaretleme,
  yenileme, sekmeler arası güncelleme, geri alma ve 390 px görünüm denendi.
- **Sıradaki iş:** Kaynaklı OpenAI yanıtlayıcısı ve alıntı doğrulaması (iş 6).

### 19.12.2026 · Codex (komisyon ayarları)
- **Yapılanlar:** Ayarlar ekranı K tasarımına geçti. Bölüm kuralları ve EK-1 sürümleri gösteriliyor.
  Yıl seçici, yaz stajı penceresini ve adlarıyla tatil listesini birlikte değiştiriyor.
- **Dosyalar:** `src/app/komisyon/ayarlar/page.tsx` ve `takvim-paneli.tsx`.
- **Doğrulama:** 175/175 test, lint ve üretim derlemesi geçti. Chrome'da menü, 2027/2026/2023
  yıl geçişleri, aynı güne denk gelen tatiller ve 390 px görünüm denendi.
- **Sıradaki iş:** Danışman ekranını K tasarımına geçir.

### 19.12.2026 · Codex (öğrenci defteri)
- **Yapılanlar:** Öğrenci defter ekranı K tasarımına geçirildi. Staj aşaması, teslim belgeleri ve
  teslim hazırlığı aynı ekranda. Ana sayfadaki süreç satırından ekrana ulaşılabiliyor.
- **Dosyalar:** `src/app/ogrenci/defter/page.tsx`, `src/app/ogrenci/page.tsx`,
  `src/components/ui/durum-rozeti.tsx` ve README.
- **Doğrulama:** 175/175 test, lint ve üretim derlemesi geçti. Chrome'da ana sayfadan geçiş, menü vurgusu,
  duyuru bağlantısı, geri dönüş ve 390 px görünüm denendi.
- **Sıradaki iş:** Komisyon ayarlarını, ardından danışman ekranını K tasarımına geçir.

### 19.12.2026 · Codex
- **Yapılanlar:** K tasarımına göre firma listesi ve firma detay sayfası eklendi. Başvurular firma adı
  ve iletişim bilgisiyle gruplanıyor. Komisyon kuyruğu firma detayına, firma detayı kendi inceleme
  sırasına bağlandı. Form karşılaştırması, firma notları ve alan onayı eklendi.
- **Dosyalar:** `src/app/komisyon/firmalar/`, `src/lib/domain/firmalar.ts`, komisyon inceleme
  bileşenleri, menü ve sentetik veri.
- **Doğrulama:** 175/175 test geçti. Lint ve üretim derlemesi başarılı. Chrome'da arama, filtreler,
  firma bağlantıları, not ve onayların kalıcılığı, J/K sırası ve 390 px görünüm denendi.
- **Sıradaki iş:** Defter, ayarlar ve danışman ekranlarını K tasarımına geçir.

### 19.12.2026 · Claude (2. oturum)
- **Yapılanlar:**
  - İş 4: Sahte veri Bilgisayar Müh.'e taşındı. 8 öğrenci (YYYY13709NNN numaralı), 6 uydurma
    bilişim firması (".ornek" alan adları, 0000'lı telefonlar). Bütün staj tarihleri tam 20 iş günü,
    yalnızca düzeltme bekleyen b-1044 bilerek hatalı.
  - Başvuru formlarının kontrolleri artık `ek1KuralDenetimi` + `kontrolMaddelerineCevir` ile
    hesaplanıyor; model maddeleri (0, 9, 10, 19, 20, 22) veride sabit.
  - `ornek-ek1.ts`: kural belgesindeki yanlış örneklerden türetilmiş 12 hatalı + 1 doğru EK-1
    okuması; her biri için beklenen yanlış/belirsiz maddeler testle doğrulanıyor.
  - İnceleme ekranındaki vurgu kimlikleri `md-N` oldu; başvuru formu ve kabuktaki örnek değerler
    güncellendi. `.claude/launch.json` eklendi (`npm run dev`, port 3000).
  - İş 3: `bitisTarihiBul(baslangic, { cumartesi, tatiller, isGunu })` yazıldı. Bitiş tarihini,
    atlanan tatilleri adlarıyla, başlangıcın iş günü/pazartesi olup olmadığını, takvim penceresini
    ve tatil takviminin o yıl için tam olup olmadığını döndürür. UYGULAMA_PLANI 4.2'deki ve kural
    belgesindeki örnekler test edildi (14 test).
  - Tatil listesi adlı hâle getirildi (`tatilTakvimi(yil)`); tarihler değişmedi.
  - Yerel kopya GitHub'daki `main` ile eşlendi; `origin` uzak deposu tanımlandı.
  - İş 2: EK-1 kural denetimi kodlandı. Yeni dosyalar `bicim.ts`, `denetim.ts`,
    `akademik-takvim.ts`; testleri `bicim.test.ts`, `denetim.test.ts`. Belgedeki doğru ve yanlış
    örneklerin hepsi test.
  - `staj-kurallari.ts`: bölüm Bilgisayar Müh., tam 20 iş günü, teslim 20 gün, form sürümleri
    Rev 00/Rev 01, tatiller yıllara göre (Kurban 2027: 15–19 Mayıs).
  - `basvuruOnKontrol`: tam 20 iş günü, cumartesi, takvim penceresi, pazartesi ve teslim süresi uyarıları.
  - Arayüzdeki "Su Ürünleri Fakültesi" yazıları, ayarlar sayfası ve asistanın süre yanıtı güncellendi.
  - Kararlar 21–23 eklendi (arife, pazartesi, md. 25).
- **Kod:** 148/148 test geçiyor; tsc, lint ve build temiz. İnceleme ekranı tarayıcıda denendi.
- **Nerede kalındı:** Sıradaki iş 5 (K tasarımını `UYGULAMA_PLANI.md`'ye göre uygulamak).

### 19.12.2026 · Claude
- **Yapılanlar:**
  - `docs/UYGULAMA_PLANI.md` yazıldı: tasarım dili, sayfa haritası, 7 ekranın içeriği, denetim,
    tarih ayarlayıcı ve asistan akışları, veri modeli notları.
  - K'nın 7 ekranının PNG'leri depoya eklendi.
  - Çalışma kuralı "her küçük adımda kaydet, commit at ve push et" olarak güncellendi.
  - Proje GitHub'a push edildi.
- **Kod:** Değişmedi. Testler: 13/13 geçiyor.
- **Nerede kalındı:** Sıradaki iş 2 (kuralları kodlamak).

### 18.12.2026 · Claude
- **Yapılanlar:**
  - Tasarım yönleri A–K hazırlandı; K seçildi.
  - K'ya firma sayfası, asistan ve Sorular ekranları eklendi.
  - Kural belgesi (`denetim_kurallari.html`) projeye alındı.
  - Bölüm ve fakülte kaynakları indirildi (`docs/kaynaklar/`).
  - Kararlar 13–20 yazıldı.
- **Kod:** Değişmedi. Testler: 13/13 geçiyor.
- **Nerede kalındı:** Uygulamaya geçilmedi. Sıradaki iş 1 (push), sonra 2 (kurallar).
- **Dikkat:**
  - KAYSİS'teki güncel fakülte yönergesi indirilemedi.
  - Kaynaklar arasında 4 çelişki var (`KAYNAKLAR.md`). Hocaya sorulacak.
