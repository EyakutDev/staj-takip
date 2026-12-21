-- Hatırlatmaların bir kez gönderilmesi için tekil anahtar. Yalnızca boş olabilen sütun ve dizin ekler.
-- AlterTable
ALTER TABLE "Bildirim" ADD COLUMN     "anahtar" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Bildirim_anahtar_key" ON "Bildirim"("anahtar");
