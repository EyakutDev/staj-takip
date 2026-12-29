-- Şifreli giriş. Yalnızca yeni alanlar ve yeni bir tablo ekler; mevcut kayıtlar değişmez.
-- AlterTable
ALTER TABLE "Kullanici" ADD COLUMN "etkin" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "oturumSurumu" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "sifreOzeti" TEXT,
ADD COLUMN "sonGiris" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "SifreBaglantisi" (
    "id" UUID NOT NULL,
    "kullaniciId" TEXT NOT NULL,
    "ozet" TEXT NOT NULL,
    "bitis" TIMESTAMP(3) NOT NULL,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SifreBaglantisi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SifreBaglantisi_kullaniciId_key" ON "SifreBaglantisi"("kullaniciId");

-- CreateIndex
CREATE UNIQUE INDEX "SifreBaglantisi_ozet_key" ON "SifreBaglantisi"("ozet");

-- AddForeignKey
ALTER TABLE "SifreBaglantisi" ADD CONSTRAINT "SifreBaglantisi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici"("id") ON DELETE CASCADE ON UPDATE CASCADE;
