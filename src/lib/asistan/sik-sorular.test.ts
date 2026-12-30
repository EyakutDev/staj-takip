import { describe, expect, it } from "vitest";
import { aramaMetni } from "../domain/metin";
import { kaynaklariAl } from "./kaynaklar";
import { kaynakliYanitlayici } from "./openai-yanitlayici";
import { SIK_SORULAR, sikSoruBul, yakinSorular } from "./sik-sorular";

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
    ["Bayram tatili staj süresine sayılır mı?", "pazar günleri sayılmaz"],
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

  it("her kaydın kendi sorusu yine o kayda gider", () => {
    expect(SIK_SORULAR.filter((s) => sikSoruBul(aramaMetni(s.soru)) !== s).map((s) => s.soru)).toEqual([]);
  });

  // Bölümün sayfasındaki sekiz soru, hocanın verdiği yanıtla (KARARLAR 45).
  it.each([
    ["Staj defteri teslim edilmek zorunda mı ve nasıl teslim edilir?", "tek PDF"],
    ["Sicil fişi zarfına imza ve kaşe gerekli mi?", "yalnızca imza yetmez"],
    ["Erasmus stajını zorunlu staja saydırabilir miyim?", "onay alın"],
    ["Tarama uygulamasının sayfaya koyduğu logo sorun olur mu?", "sorun olmaz"],
    ["Belgeleri tarayıcıyla mı taratmalıyım, fotoğrafını mı çekmeliyim?", "Fark etmez"],
    ["Yalnızca stajı kalmış öğrenci ne zaman staj yapabilir?", "yıl boyunca"],
    ["Sicil fişi zarfını öğrenci işleri mi mühürler?", "Hayır, zarfı işyeri"],
    ["Haftada iki günüm boş, dönem içi staj yapabilir miyim?", "üç günden az olamaz"],
    ["Defteri ne zaman teslim etmeliyim?", "30 gün"],
    ["Staja kaç gün önce başvurmalıyım?", "en az 10 gün"],
    ["Staja 18 gün kala yüklersem kabul edilir mi?", "en az 10 gün"],
    ["El kitabında 15 gün yazıyor, formda 20. Hangisi geçerli?", "en az 10 gün"],
    ["Hocam merhaba, başvuruyu en geç ne zaman yapmam lazım?", "16 Temmuz"],
    ["28 Ekim iş günü sayılır mı?", "tam iş günü sayılır"],
    ["hastalandım rapor aldım ne yapacağım", "eksik kalan günler"],
    ["Stajda rapor alırsam ne olur?", "eksik kalan günler"],
    ["staj yerimi değiştirmek istiyorum", "geçerli bir sebep"],
    ["stajım reddedildi itiraz edebilir miyim", "5 iş günü"],
    ["Yurt dışında staj yapabilir miyim?", "bölüm onayı yeterlidir"],
    ["Dönem içi staj için hangi belgeler gerekli?", "EK-1A"],
    ["Dönem içi staj ne zaman başlar?", "güz veya bahar yarıyılında"],
    ["Sorumlu mühendis kim olmalı?", "başka daldan"],
    ["staj zorunlu mu", "40 iş günüdür"],
    ["Staj defteri nasıl doldurulur?", "en az 1 sayfa"],
    ["başvurum ne durumda", "Sonuç sistemde görünür"],
  ])("bölümün bilgi sayfasından yanıtlar: %s", async (soru, ifade) => {
    const y = await yanitla(soru);
    expect(y.tur === "YANIT" && y.kaynaklar.map((k) => k.alinti).join(" ")).toContain(ifade);
  });

  it.each([
    ["Sigorta girişim ne zaman yapılır?", "Sigorta girişimi ne zaman kontrol etmeliyim?"],
    ["Bütünlemeye kalırsam staj yapabilir miyim?", "Bütünleme döneminde staj yapabilir miyim?"],
    ["Dönem içi staj kaç gün?", "Dönem içi staj haftada kaç gün yapılır?"],
  ])("tam tanımadığı soruda yakın soruyu önerir: %s", async (soru, oneri) => {
    const y = await yanitla(soru);
    expect(y.tur === "ONERI" && y.sorular).toContain(oneri);
    expect(yakinSorular(aramaMetni(soru)).length).toBeLessThanOrEqual(3);
  });

  it.each(["Kampüste kedi beslenen kulübe nerede?", "Staj defterimi kaybettim", "Evden online staj yapabilir miyim?"])(
    "yakın soru yoksa komisyona aktarır: %s", async (soru) => expect((await yanitla(soru)).tur).toBe("YETKILIYE_AKTARILDI"));

  it.each([
    "Stajımı iki firmaya bölebilir miyim?",
    "Kampüste kedi beslenen kulübe nerede?", "Mezun durumundayım, hangi belgeler gerekli?",
    "Staj 3 gün kısalırsa ne olur?", "Dönem içi staj kaç gün?",
    "Arkadaşım ile aynı firmada staj yapmaya izin verilir mi?", "Arkadaşıma tavsiye mektubu verir misiniz?",
    "Sigortasız çalışırsam kim ceza öder?", "Hangi firmalar öğrenci alıyor?", "Hangi şirkette staj yapmalıyım?",
    "Defterimi kaybettim ne zaman yenisini alabilirim?", "Defterin kodunu nereden alırım?", "Hangi form eksik?",
    "Sicil fişini nasıl alabilirim?", "Onay gelmedi ama sigorta yapıldı başlayayım mı?", "Kaç gün staj yaptım?",
    "Stajda kaç gün izin kullanabilirim?", "Staj süresi ne zaman başlar?", "Mühendis olmayan biri imzalayabilir mi?",
    "OBS'ye giremiyorum", "EK-2'yi kim imzalar?", "Kaç staj yapan öğrenci var?",
    "Sigorta girişim ne zaman yapılır?", "Evrakları kargoyla firmaya gönderebilir miyim?", "Cumartesi bölüm açık mı sayılır?",
    "Sadece bir dersim kaldı, ne zaman staj yapabilirim?", "Staj yeri bulamadım, ne yapmalıyım?", "Hastanede staj yapabilir miyim?",
    "Yaz stajını haftada iki gün yapabilir miyim?", "Erasmus stajına nasıl başvururum?", "Başvurum reddedildi, itiraz edebilir miyim?",
    "Bütünlemeden sonra staj yapabilir miyim?", "Zarfı açarsam ne olur?", "Defterdeki tarihi değiştirebilir miyim?",
    "Defteri teslim etmezsem ne olur?", "Defteri geç teslim edersem ne olur?", "Dönem içinde staj yapmak zorunda mıyım?",
    "Sigortayı kontrol etmezsem ne olur?", "Defteri doldurmadım ne olur?", "Staj yerimi değiştirmezsem ne olur?", "Belgeyi yüklemezsem ne olur?",
    "EK-2 formunu doldurmazsam ne olur?", "Bütünlemede staj yapmayacağım", "Staj videosu zorunlu mu?", "20 gün staj geçerli mi?", "Gönüllü staj zorunlu mu?", "Stajda sigorta zorunlu mu?", "Kaç başvuru yapabilirim?", "Sicil fişini ne zaman verirler?", "Staj raporu gerekli mi?",
    "Sınıf tekrarı yaptım, hangi sınıfta sayılırım?", "2034 yazında başvurular hangi günlerde açılacak?",
  ])("emin olmadığı soruya kalıp yanıt vermez: %s", (soru) => expect(sikSoruBul(aramaMetni(soru))).toBeUndefined());
});
