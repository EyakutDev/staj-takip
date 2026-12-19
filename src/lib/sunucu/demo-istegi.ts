const YEREL_ADRES = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/iu;

export function demoIstegi(request: Request) {
  const host = request.headers.get("host") ?? new URL(request.url).host;
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  const dogrudan = !origin || origin === `http://${host}` || origin === `https://${host}`;
  return {
    ayniKoken: (!site || site === "none" || site === "same-origin") && (dogrudan || site === "same-origin"),
    yerel: YEREL_ADRES.test(host),
  };
}

/**
 * İstekte gönderilmiş bir gövde var mı? Next.js boş bir POST'ta da `request.body` akışını dolu
 * verdiği için akışa değil başlıklara bakılır: uzunluğu sıfırdan büyükse ya da parça parça
 * gönderiliyorsa gövde vardır.
 */
export function govdeVar(request: Request) {
  const uzunluk = request.headers.get("content-length");
  if (uzunluk !== null) return uzunluk.trim() !== "0";
  return request.headers.has("transfer-encoding");
}
