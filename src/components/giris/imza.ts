/**
 * İmza her zaman yazılan addan türetilir: aynı ad hep aynı imzayı atar. Yalnızca görseldir,
 * hiçbir yere kaydedilmez. 180x84'lük kutu için SVG yolu döner.
 */
export function imzaYolu(ad: string) {
  let t = 2166136261;
  for (const h of ad) t = Math.imul(t ^ h.charCodeAt(0), 16777619);
  const r = () => {
    t ^= t << 13; t ^= t >>> 17; t ^= t << 5;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 6; i++) r();
  const e = r() * 9;
  const y = 0.6 + r() * 0.8;
  const taban = 50 + r() * 8;
  // İlk harf: ilmek, dik iniş ya da geniş kavis.
  const baslar = [
    [[12, taban + 6], [22 + e, 12], [38, 26], [20, taban + 12], [46, taban - 4]],
    [[30, 14], [20, taban + 8], [14, taban - 6], [34 + e, 24], [44, taban]],
    [[40, 18], [16, 24 + e], [14, taban], [36, taban + 6], [40, 34], [52, taban - 2]],
  ];
  const n: number[][] = [...baslar[Math.floor(r() * 3)]];
  const adet = 2 + Math.floor(r() * 4);
  const g = 74 / adet;
  for (let i = 0, x = 50; i < adet; i++, x += g) {
    const tur = r();
    const b = (tur > 0.62 ? 34 : 12 + r() * 8) * y;
    n.push([x + g * 0.42, taban - b], [x + g * (0.62 + r() * 0.25), taban + (tur < 0.2 ? 20 : 2 + r() * 5)]);
    if (tur > 0.8) n.push([x + g * 0.5, taban - 6]);
  }
  const son = r();
  if (son < 0.34) n.push([146, taban - 14], [172, taban - 20 + e], [118, 74], [44 + e * 3, 70]);
  else if (son < 0.67) n.push([140, taban - 8], [156, taban + 4], [176, taban - 26]);
  else n.push([150, taban - 22], [140, 16], [96, 14 + e], [40, 24]);

  const s = (d: number) => d.toFixed(1);
  let d = `M${s(n[0][0])},${s(n[0][1])}`;
  for (let i = 0; i < n.length - 1; i++) {
    const a = n[i - 1] ?? n[i], b = n[i], c = n[i + 1], f = n[i + 2] ?? c;
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (f[0] - b[0]) / 6, c[1] - (f[1] - b[1]) / 6, c[0], c[1]].map(s).join(" ")}`;
  }
  return d;
}
