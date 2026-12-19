-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Rol" AS ENUM ('OGRENCI', 'KOMISYON', 'BURO', 'DANISMAN', 'YONETICI');

-- CreateEnum
CREATE TYPE "BasvuruDurumu" AS ENUM ('TASLAK', 'GONDERILDI', 'INCELENIYOR', 'DUZELTME_BEKLIYOR', 'ONAYLANDI', 'BUROYA_ILETILDI', 'STAJDA', 'STAJ_SONU_INCELEME', 'STAJ_SONU_DUZELTME', 'TAMAMLANDI');

-- CreateEnum
CREATE TYPE "BelgeTuru" AS ENUM ('BASVURU_FORMU', 'BASVURU_EXCEL', 'EK2_UCRET_FORMU', 'KABUL_BELGESI', 'STAJ_DEFTERI', 'SICIL_FISI');

-- CreateEnum
CREATE TYPE "BelgeDurumu" AS ENUM ('YUKLENMEDI', 'INCELEMEDE', 'KABUL', 'DUZELTME');

-- CreateEnum
CREATE TYPE "KontrolSonucu" AS ENUM ('TAMAM', 'EKSIK', 'OKUNAMADI', 'UYARI');

-- CreateEnum
CREATE TYPE "KontrolKaynagi" AS ENUM ('KURAL', 'YAPAY_ZEKA', 'INSAN');

-- CreateEnum
CREATE TYPE "GonderimDurumu" AS ENUM ('GONDERILDI', 'HATA');

-- CreateEnum
CREATE TYPE "AktarmaNedeni" AS ENUM ('KAYNAK_YOK', 'KAYNAK_YETERSIZ', 'CELISKI');

-- CreateEnum
CREATE TYPE "YanitDurumu" AS ENUM ('OTOMATIK', 'YETKILI_INCELEDI', 'YETKILI_DUZELTTI', 'KOMISYON_ONAYLI');

-- CreateTable
CREATE TABLE "Bolum" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "fakulte" TEXT NOT NULL,
    "kurallar" JSONB NOT NULL,

    CONSTRAINT "Bolum_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Kullanici" (
    "id" TEXT NOT NULL,
    "eposta" TEXT NOT NULL,
    "unvan" TEXT,
    "ad" TEXT NOT NULL,
    "soyad" TEXT NOT NULL,
    "rol" "Rol" NOT NULL,
    "numara" TEXT,
    "telefon" TEXT,
    "bolumId" TEXT NOT NULL,
    "danismanId" TEXT,

    CONSTRAINT "Kullanici_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Firma" (
    "id" TEXT NOT NULL,
    "ad" TEXT NOT NULL,
    "sehir" TEXT NOT NULL,

    CONSTRAINT "Firma_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Basvuru" (
    "id" TEXT NOT NULL,
    "ogrenciId" TEXT NOT NULL,
    "bolumId" TEXT NOT NULL,
    "firmaId" TEXT NOT NULL,
    "donem" TEXT NOT NULL,
    "baslangic" DATE NOT NULL,
    "bitis" DATE NOT NULL,
    "ucretli" BOOLEAN NOT NULL,
    "durum" "BasvuruDurumu" NOT NULL DEFAULT 'TASLAK',
    "ek1" JSONB,
    "ogrenciAciklamasi" TEXT,
    "sigortaGonderimId" TEXT,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "guncellenme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Basvuru_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Belge" (
    "id" TEXT NOT NULL,
    "basvuruId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "tur" "BelgeTuru" NOT NULL,
    "durum" "BelgeDurumu" NOT NULL DEFAULT 'YUKLENMEDI',
    "komisyonNotu" TEXT,
    "degisiklikler" JSONB,

    CONSTRAINT "Belge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BelgeSurumu" (
    "id" TEXT NOT NULL,
    "belgeId" TEXT NOT NULL,
    "surum" INTEGER NOT NULL,
    "dosyaAdi" TEXT NOT NULL,
    "dosyaYolu" TEXT,
    "sha256" TEXT,
    "sayfaSayisi" INTEGER NOT NULL,
    "yuklenme" TIMESTAMP(3) NOT NULL,
    "reddedilenSayfalar" INTEGER[],

    CONSTRAINT "BelgeSurumu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KontrolMaddesi" (
    "id" TEXT NOT NULL,
    "belgeId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "kod" TEXT NOT NULL,
    "baslik" TEXT NOT NULL,
    "sonuc" "KontrolSonucu" NOT NULL,
    "aciklama" TEXT,
    "kaynak" "KontrolKaynagi" NOT NULL,
    "bolge" JSONB,

    CONSTRAINT "KontrolMaddesi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IslemKaydi" (
    "id" TEXT NOT NULL,
    "basvuruId" TEXT,
    "kullaniciId" TEXT,
    "yapan" TEXT NOT NULL,
    "islem" TEXT NOT NULL,
    "detay" TEXT,
    "tarih" TIMESTAMP(3) NOT NULL,
    "sira" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "IslemKaydi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SigortaGonderimi" (
    "id" TEXT NOT NULL,
    "alici" TEXT NOT NULL,
    "gonderen" TEXT NOT NULL,
    "ogrenciSayisi" INTEGER NOT NULL,
    "dosyaYolu" TEXT,
    "durum" "GonderimDurumu" NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SigortaGonderimi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bildirim" (
    "id" TEXT NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "baslik" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "baglanti" TEXT,
    "okundu" BOOLEAN NOT NULL DEFAULT false,
    "tarih" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bildirim_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tatil" (
    "id" TEXT NOT NULL,
    "bolumId" TEXT NOT NULL,
    "tarih" DATE NOT NULL,
    "ad" TEXT NOT NULL,

    CONSTRAINT "Tatil_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SoruGrubu" (
    "id" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "baslik" TEXT NOT NULL,
    "ogrenciSayisi" INTEGER NOT NULL,
    "kapsam" TEXT NOT NULL,
    "aktarmaNedeni" "AktarmaNedeni",
    "aktarma" JSONB,
    "yanitDurumu" "YanitDurumu",
    "yanit" JSONB,

    CONSTRAINT "SoruGrubu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OgrenciSorusu" (
    "id" TEXT NOT NULL,
    "grupId" TEXT NOT NULL,
    "sira" INTEGER NOT NULL,
    "ogrenciId" TEXT,
    "ogrenciAdi" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OgrenciSorusu_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Kullanici_eposta_key" ON "Kullanici"("eposta");

-- CreateIndex
CREATE UNIQUE INDEX "Kullanici_numara_key" ON "Kullanici"("numara");

-- CreateIndex
CREATE UNIQUE INDEX "Firma_ad_key" ON "Firma"("ad");

-- CreateIndex
CREATE INDEX "Basvuru_durum_idx" ON "Basvuru"("durum");

-- CreateIndex
CREATE INDEX "Basvuru_donem_firmaId_idx" ON "Basvuru"("donem", "firmaId");

-- CreateIndex
CREATE UNIQUE INDEX "Belge_basvuruId_sira_key" ON "Belge"("basvuruId", "sira");

-- CreateIndex
CREATE UNIQUE INDEX "BelgeSurumu_belgeId_surum_key" ON "BelgeSurumu"("belgeId", "surum");

-- CreateIndex
CREATE UNIQUE INDEX "KontrolMaddesi_belgeId_sira_key" ON "KontrolMaddesi"("belgeId", "sira");

-- CreateIndex
CREATE INDEX "IslemKaydi_basvuruId_tarih_idx" ON "IslemKaydi"("basvuruId", "tarih");

-- CreateIndex
CREATE UNIQUE INDEX "Tatil_bolumId_tarih_ad_key" ON "Tatil"("bolumId", "tarih", "ad");

-- CreateIndex
CREATE INDEX "SoruGrubu_aktarmaNedeni_idx" ON "SoruGrubu"("aktarmaNedeni");

-- CreateIndex
CREATE INDEX "SoruGrubu_yanitDurumu_idx" ON "SoruGrubu"("yanitDurumu");

-- AddForeignKey
ALTER TABLE "Kullanici" ADD CONSTRAINT "Kullanici_bolumId_fkey" FOREIGN KEY ("bolumId") REFERENCES "Bolum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Kullanici" ADD CONSTRAINT "Kullanici_danismanId_fkey" FOREIGN KEY ("danismanId") REFERENCES "Kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Basvuru" ADD CONSTRAINT "Basvuru_ogrenciId_fkey" FOREIGN KEY ("ogrenciId") REFERENCES "Kullanici"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Basvuru" ADD CONSTRAINT "Basvuru_bolumId_fkey" FOREIGN KEY ("bolumId") REFERENCES "Bolum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Basvuru" ADD CONSTRAINT "Basvuru_firmaId_fkey" FOREIGN KEY ("firmaId") REFERENCES "Firma"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Basvuru" ADD CONSTRAINT "Basvuru_sigortaGonderimId_fkey" FOREIGN KEY ("sigortaGonderimId") REFERENCES "SigortaGonderimi"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Belge" ADD CONSTRAINT "Belge_basvuruId_fkey" FOREIGN KEY ("basvuruId") REFERENCES "Basvuru"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BelgeSurumu" ADD CONSTRAINT "BelgeSurumu_belgeId_fkey" FOREIGN KEY ("belgeId") REFERENCES "Belge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KontrolMaddesi" ADD CONSTRAINT "KontrolMaddesi_belgeId_fkey" FOREIGN KEY ("belgeId") REFERENCES "Belge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslemKaydi" ADD CONSTRAINT "IslemKaydi_basvuruId_fkey" FOREIGN KEY ("basvuruId") REFERENCES "Basvuru"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IslemKaydi" ADD CONSTRAINT "IslemKaydi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bildirim" ADD CONSTRAINT "Bildirim_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tatil" ADD CONSTRAINT "Tatil_bolumId_fkey" FOREIGN KEY ("bolumId") REFERENCES "Bolum"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OgrenciSorusu" ADD CONSTRAINT "OgrenciSorusu_grupId_fkey" FOREIGN KEY ("grupId") REFERENCES "SoruGrubu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OgrenciSorusu" ADD CONSTRAINT "OgrenciSorusu_ogrenciId_fkey" FOREIGN KEY ("ogrenciId") REFERENCES "Kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;
