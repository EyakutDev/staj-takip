import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Uygulama kodundaki `@/...` yollarını testlerde de çözer (tsconfig.json ile aynı).
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
