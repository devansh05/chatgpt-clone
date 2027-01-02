import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  globalIgnores([
    // Next.js
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",

    // Cloudflare
    ".cloudflare/**",
    ".wrangler/**",
    "cloudflare-env.d.ts",

    // OpenNext
    ".open-next/**",

    // vinext and Vite
    ".vinext/**",
    "dist/**",
  ]),
]);

export default eslintConfig;
