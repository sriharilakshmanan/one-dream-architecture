import { defineConfig, devices } from "@playwright/test";

// PORT lets parallel worktrees run the suite side by side.
const port = Number(process.env.PORT ?? 4391);

// The single test seam: the static site, built from recorded Prismic responses in tests/fixtures.
// A second build with an analytics token goes to dist-analytics, for the one test that reads it.
export default defineConfig({
  testDir: "tests",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `export PRISMIC_FIXTURES=tests/fixtures PRISMIC_REPOSITORY=fixture WEB3FORMS_ACCESS_KEY=00000000-0000-4000-8000-000000000001 && CF_WEB_ANALYTICS_TOKEN=fixture-token astro build --outDir dist-analytics && CF_WEB_ANALYTICS_TOKEN= astro build && astro preview --ignore-lock --port ${port}`,
    url: `http://localhost:${port}`,
    timeout: 120_000,
  },
});
