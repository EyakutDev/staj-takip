ALTER TABLE "BelgeSurumu" ADD COLUMN "ek1Karsilastirma" JSONB;

CREATE TABLE "Ek1Cikti" (
    "id" UUID NOT NULL,
    "ogrenciId" TEXT NOT NULL,
    "basvuruId" TEXT,
    "donem" TEXT NOT NULL,
    "alanlar" JSONB NOT NULL,

    CONSTRAINT "Ek1Cikti_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Ek1Cikti_ogrenciId_donem_idx" ON "Ek1Cikti"("ogrenciId", "donem");
ALTER TABLE "Ek1Cikti" ADD CONSTRAINT "Ek1Cikti_ogrenciId_fkey" FOREIGN KEY ("ogrenciId") REFERENCES "Kullanici"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Ek1Cikti" ADD CONSTRAINT "Ek1Cikti_basvuruId_fkey" FOREIGN KEY ("basvuruId") REFERENCES "Basvuru"("id") ON DELETE CASCADE ON UPDATE CASCADE;
