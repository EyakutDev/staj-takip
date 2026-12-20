-- Danışmanın OBS not girişini işaretlediği an. Yalnızca boş olabilen sütun ekler.
-- AlterTable
ALTER TABLE "Basvuru" ADD COLUMN     "notGirildi" TIMESTAMP(3);
