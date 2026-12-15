import { defineConfig } from "cf/config";

// The site is an assets-only Worker: `npm run deploy` uploads the built dist/ with no Worker code.
export default defineConfig({
  worker: {
    name: "one-dream-architecture",
    compatibilityDate: "2026-12-14",
    // Unknown URLs get dist/404.html with a 404 status.
    assets: { notFoundHandling: "404-page" },
  },
});
