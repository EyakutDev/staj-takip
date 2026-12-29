import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // src/proxy.ts varken gövde bu sınırda kesilir; en büyük yükleme 15 MB (belgeler/dosya.ts).
  experimental: { proxyClientMaxBodySize: "16mb" },
  // exceljs'in unzipper'ı isteğe bağlı (kurulu olmayan) @aws-sdk/client-s3'ü anıyor; paketlenince derleme durur.
  serverExternalPackages: ["exceljs"],
  outputFileTracingIncludes: {
    "/api/asistan": ["./docs/kaynaklar/metin/*.txt", "./docs/denetim_kurallari.html"],
    "/api/ek1-denetim": ["./public/sentetik-ek1/*.pdf"],
    "/api/basvurular/ek1-pdf": ["./src/lib/ek1-pdf/*.pdf", "./src/lib/ek1-pdf/*.ttf", "./src/lib/ek1-pdf/*-OFL.txt"],
    "/api/basvurular/[id]/gunluk": ["./src/lib/defter/*.docx"],
    "/api/basvurular/hazir-belge": ["./src/lib/hazir-belgeler/*.pdf", "./src/lib/hazir-belgeler/*.xlsx", "./src/lib/ek1-pdf/*.ttf"],
    // PDF ve yerel OCR ayrı Node sürecinde yüklenir.
    "/api/belgeler": [
      "./src/lib/ek1-pdf/taramayi-oku.mjs",
      "./node_modules/@napi-rs/canvas*/**/*", "./node_modules/@tesseract.js-data/tur/**/*",
      "./node_modules/pdfjs-dist/legacy/build/*", "./node_modules/pdfjs-dist/package.json",
      "./node_modules/jsqr/dist/*", "./node_modules/jsqr/package.json",
      "./node_modules/tesseract.js/src/**/*", "./node_modules/tesseract.js/package.json",
      "./node_modules/tesseract.js-core/*",
      "./node_modules/bmp-js/**/*", "./node_modules/idb-keyval/**/*",
      "./node_modules/is-url/**/*", "./node_modules/node-fetch/**/*",
      "./node_modules/regenerator-runtime/**/*", "./node_modules/wasm-feature-detect/**/*",
      "./node_modules/zlibjs/**/*", "./node_modules/whatwg-url/**/*",
      "./node_modules/tr46/**/*", "./node_modules/webidl-conversions/**/*",
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
