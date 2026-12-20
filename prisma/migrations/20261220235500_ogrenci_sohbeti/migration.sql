CREATE TABLE "SohbetKaydi" (
    "id" SERIAL NOT NULL,
    "ogrenciId" TEXT NOT NULL,
    "soru" TEXT NOT NULL,
    "yanit" JSONB NOT NULL,
    "tarih" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SohbetKaydi_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SohbetKaydi_ogrenciId_id_idx" ON "SohbetKaydi"("ogrenciId", "id");

ALTER TABLE "SohbetKaydi" ADD CONSTRAINT "SohbetKaydi_ogrenciId_fkey"
    FOREIGN KEY ("ogrenciId") REFERENCES "Kullanici"("id") ON DELETE CASCADE ON UPDATE CASCADE;
