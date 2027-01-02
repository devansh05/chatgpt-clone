import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "ai-chat-assistant",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-31",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DATABASE_URL: bindings.secret(),
      CLERK_SECRET_KEY: bindings.secret(),
      OPENAI_API_KEY: bindings.secret(),
    },
  }),
});
