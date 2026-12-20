import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  outputFileTracingIncludes: {
    "/api/asistan": ["./docs/kaynaklar/metin/*.txt", "./docs/denetim_kurallari.html"],
    "/api/ek1-denetim": ["./public/sentetik-ek1/*.pdf"],
    "/api/basvurular/ek1-pdf": ["./src/lib/ek1-pdf/*.pdf", "./src/lib/ek1-pdf/*.ttf", "./src/lib/ek1-pdf/*-OFL.txt"],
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
