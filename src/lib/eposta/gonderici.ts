import nodemailer, { type SendMailOptions } from "nodemailer";

export interface Eposta {
  alici: string;
  konu: string;
  metin: string;
  ekler?: { ad: string; icerik: Buffer; tur: string }[];
}

/** nodemailer taşıyıcısının bize gereken kısmı; testler sahtesini verir. */
export interface EpostaTasiyici {
  sendMail(ileti: SendMailOptions): Promise<{ messageId?: string }>;
}

export const GONDEREN = "Staj Takip <staj-takip@ornek.edu.tr>";
const YEREL = new Set(["127.0.0.1", "localhost", "::1"]);

/**
 * Geliştirmede e-postalar yalnızca bilgisayardaki Mailpit'e gider (SMTP 127.0.0.1:1025,
 * arayüz http://127.0.0.1:8025). Yerel olmayan bir SMTP sunucusu bilerek reddedilir:
 * sentetik veri gerçek adreslere gitmesin. Gerçek gönderim, kurumun sunucusu ve onayıyla
 * ayrıca açılacak.
 */
export function smtpAyari(env: Record<string, string | undefined> = process.env) {
  const host = env.SMTP_HOST?.trim() || "127.0.0.1";
  const port = Number(env.SMTP_PORT ?? 1025);
  if (!YEREL.has(host)) throw new Error(`Yalnızca yerel SMTP (Mailpit) kullanılabilir; ${host} reddedildi.`);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("SMTP_PORT geçersiz.");
  return { host, port };
}

export function mailpitTasiyicisi(): EpostaTasiyici {
  const { host, port } = smtpAyari();
  return nodemailer.createTransport({ host, port, secure: false, ignoreTLS: true, connectionTimeout: 5000, socketTimeout: 10000 });
}

/** E-posta sunucusu şu an yanıt veriyor mu? Vermiyorsa ekranda "gönderdik" denmez. */
export async function epostaHazir() {
  try {
    const { host, port } = smtpAyari();
    await nodemailer.createTransport({ host, port, secure: false, ignoreTLS: true, connectionTimeout: 2000, greetingTimeout: 2000, socketTimeout: 3000 }).verify();
    return true;
  } catch {
    return false;
  }
}

export async function epostaGonder(eposta: Eposta, tasiyici: EpostaTasiyici = mailpitTasiyicisi()) {
  const sonuc = await tasiyici.sendMail({
    from: GONDEREN,
    to: eposta.alici,
    subject: eposta.konu,
    text: eposta.metin,
    attachments: eposta.ekler?.map((e) => ({ filename: e.ad, content: e.icerik, contentType: e.tur })),
  });
  return sonuc.messageId;
}
