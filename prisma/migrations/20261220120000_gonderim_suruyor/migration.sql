-- Sigorta gönderimi e-posta yoldayken öğrencileri ayırmak için yeni durum. Veri silmez.
ALTER TYPE "GonderimDurumu" ADD VALUE 'GONDERILIYOR' BEFORE 'GONDERILDI';
