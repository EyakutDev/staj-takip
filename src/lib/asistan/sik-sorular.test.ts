import { describe, expect, it } from "vitest";
import { aramaMetni } from "../domain/metin";
import { kaynaklariAl } from "./kaynaklar";
import { kaynakliYanitlayici } from "./openai-yanitlayici";
import { SIK_SORULAR, sikSoruBul } from "./sik-sorular";

const yanitla = (soru: string) => kaynakliYanitlayici().yanitla(soru);

describe("sık sorular (ücretli model yokken)", () => {
  it("her alıntı gösterdiği kaynakta birebir bulunur", async () => {
    const kaynaklar = await kaynaklariAl();
    const eksik = SIK_SORULAR.flatMap((s) => s.alintilar)
      .filter(([belge, alinti]) => alinti.length < 24 || !kaynaklar.some((k) => k.belge === belge && k.metin.includes(alinti)));
    expect(eksik).toEqual([]);
  });

  it.each([
    ["Yaz stajı kaç iş günü?", "20 iş günüdür"],
    ["Staj kaç gün?", "20 iş günüdür"],
    ["Toplam kaç staj yapmam gerekiyor?", "20 şer günlük 2 staj"],
    ["Staj başvurusu için hangi belgeler gerekli?", "EK-1"],
    ["Sigorta girişini ne zaman kontrol etmeliyim?", "4A İşe Giriş"],
    ["Sigortamı kim yatırıyor?", "Fakültemizce"],
    ["Staj defterine kaç sayfa yazmalıyım?", "en az 1 sayfa"],
    ["Deftere fotoğraf koyabilir miyim?", "fotoğraf ve ekran görüntüleri"],
    ["Defteri kim imzalıyor?", "işyeri sorumlusu"],
    ["Sicil fişini kim dolduruyor?", "işyeri tarafından"],
    ["Kaşe ıslak mı olmalı?", "ıslak imza"],
    ["Sorumlu mühendis olmayan işyerinde staj kabul edilir mi?", "Sorumlu mühendis"],
    ["EK-2'yi doldurmam gerekiyor mu?", "ücret alınacaksa"],
    ["Başvurular ne zaman açılıyor?", "1 Haziran"],
    ["Firmada mühendis yoksa staj yapabilir miyim?", "Sorumlu mühendis"],
    ["Onay e-postası gelmedi ne yapmalıyım?", "10 gün kala"],
    ["Bayram tatili staj süresine sayılır mı?", "iş günü sayılmaz"],
    ["Bilgisayar mühendisliğinde toplam kaç iş günü zorunlu staj var?", "40 iş günüdür"],
    ["Defteri kargoyla gönderebilir miyim?", "kargo kabul edilmez"],
    ["Ücret alırsam hangi formu hazırlamalıyım?", "EK-2"],
    ["Cumartesi iş günü sayılır mı?", "iş günü olarak kabul edilir"],
    ["Gönüllü staj yapabilir miyim?", "gönüllü staj olanağı"],
  ])("kaynaktan yanıtlar: %s", async (soru, ifade) => {
    const y = await yanitla(soru);
    expect(y.tur).toBe("YANIT");
    expect(y.tur === "YANIT" && y.kaynaklar.map((k) => k.alinti).join(" ")).toContain(ifade);
  });

  it("defter teslim süresinde kaynaklar çeliştiği için komisyona aktarır", async () => {
    expect(await yanitla("Defteri ne zaman teslim etmeliyim?")).toMatchObject({ tur: "YETKILIYE_AKTARILDI", neden: "CELISKI" });
  });

  it.each([
    "Stajda rapor alırsam ne olur?", "Yurt dışında staj yapabilir miyim?", "Stajımı iki firmaya bölebilir miyim?",
    "Kampüste kedi beslenen kulübe nerede?", "Staja kaç gün önce başvurmalıyım?", "Mezun durumundayım, hangi belgeler gerekli?",
    "Staj 3 gün kısalırsa ne olur?", "Dönem içi staj için hangi belgeler gerekli?", "Dönem içi staj kaç gün?",
    "Arkadaşım ile aynı firmada staj yapmaya izin verilir mi?", "Arkadaşıma tavsiye mektubu verir misiniz?",
    "Sigortasız çalışırsam kim ceza öder?", "Hangi firmalar öğrenci alıyor?", "Hangi şirkette staj yapmalıyım?",
    "Defterimi kaybettim ne zaman yenisini alabilirim?", "Defterin kodunu nereden alırım?", "Hangi form eksik?",
    "Sicil fişini nasıl alabilirim?", "Onay gelmedi ama sigorta yapıldı başlayayım mı?", "Kaç gün staj yaptım?",
    "Stajda kaç gün izin kullanabilirim?", "Staj süresi ne zaman başlar?", "Mühendis olmayan biri imzalayabilir mi?",
    "Sorumlu mühendis kim olmalı?", "OBS'ye giremiyorum", "EK-2'yi kim imzalar?", "Kaç staj yapan öğrenci var?",
    "Sigorta girişim ne zaman yapılır?", "Evrakları kargoyla firmaya gönderebilir miyim?", "Cumartesi bölüm açık mı sayılır?",
    "Sınıf tekrarı yaptım, hangi sınıfta sayılırım?", "2034 yazında başvurular hangi günlerde açılacak?",
  ])("emin olmadığı soruya kalıp yanıt vermez: %s", (soru) => expect(sikSoruBul(aramaMetni(soru))).toBeUndefined());
});
