import { describe, expect, it, vi } from "vitest";
import { epostaGonder, GONDEREN, smtpAyari, type EpostaTasiyici } from "./gonderici";

describe("SMTP ayarı", () => {
  it("varsayılan yerel Mailpit'tir", () => {
    expect(smtpAyari({})).toEqual({ host: "127.0.0.1", port: 1025 });
  });

  it("yerel adları kabul eder", () => {
    expect(smtpAyari({ SMTP_HOST: "localhost", SMTP_PORT: "2525" })).toEqual({ host: "localhost", port: 2525 });
  });

  it("yerel olmayan sunucuyu reddeder", () => {
    expect(() => smtpAyari({ SMTP_HOST: "smtp.gmail.com" })).toThrow(/yerel SMTP/);
    expect(() => smtpAyari({ SMTP_HOST: "127.0.0.1.ornek.com" })).toThrow(/yerel SMTP/);
  });

  it("geçersiz portu reddeder", () => {
    expect(() => smtpAyari({ SMTP_PORT: "0" })).toThrow(/SMTP_PORT/);
    expect(() => smtpAyari({ SMTP_PORT: "abc" })).toThrow(/SMTP_PORT/);
  });
});

describe("e-posta gönderimi", () => {
  it("iletiyi eki ile taşıyıcıya verir", async () => {
    const sendMail = vi.fn<EpostaTasiyici["sendMail"]>(async () => ({ messageId: "<1@mailpit>" }));
    const no = await epostaGonder(
      { alici: "staj-burosu@ornek.edu.tr", konu: "Liste", metin: "Ektedir.", ekler: [{ ad: "a.xlsx", icerik: Buffer.from("x"), tur: "t" }] },
      { sendMail },
    );
    expect(no).toBe("<1@mailpit>");
    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      from: GONDEREN, to: "staj-burosu@ornek.edu.tr", subject: "Liste", text: "Ektedir.",
      attachments: [{ filename: "a.xlsx", content: Buffer.from("x"), contentType: "t" }],
    }));
  });
});
