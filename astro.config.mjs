import sitemap from "@astrojs/sitemap";
import { defineConfig, envField, fontProviders } from "astro/config";

const site = "https://onedreamarchitecture.com";

export default defineConfig({
  site,
  // Pages build to page.html, so Cloudflare serves /privacy-policy without redirecting to /privacy-policy/.
  build: { format: "file" },
  integrations: [sitemap({ filter: (page) => page !== `${site}/thank-you` })],
  // Variables are read at build time; Workers Builds takes them as build variables.
  env: {
    schema: {
      PRISMIC_REPOSITORY: envField.string({ context: "server", access: "public" }),
      PRISMIC_ACCESS_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
      WEB3FORMS_ACCESS_KEY: envField.string({ context: "server", access: "public" }),
      CF_WEB_ANALYTICS_TOKEN: envField.string({ context: "server", access: "public", optional: true }),
      // Test builds only: a folder of recorded Prismic responses, read instead of the network.
      PRISMIC_FIXTURES: envField.string({ context: "server", access: "public", optional: true }),
    },
  },
  // Self-hosted from the installed @fontsource/outfit, so builds make no font requests.
  fonts: [
    {
      provider: fontProviders.npm({ remote: false }),
      name: "Outfit",
      cssVariable: "--font-outfit",
      weights: [300, 400, 500, 600],
      styles: ["normal"],
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
    },
  ],
});
