import { defineConfig, devices } from "@playwright/test";

// PORT lets parallel worktrees run the suite side by side.
const port = Number(process.env.PORT ?? 4391);

// The single test seam: the static site, built from recorded Prismic responses in tests/fixtures.
export default defineConfig({
  testDir: "tests",
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `PRISMIC_FIXTURES=tests/fixtures PRISMIC_REPOSITORY=fixture astro build && astro preview --ignore-lock --port ${port}`,
    url: `http://localhost:${port}`,
    timeout: 120_000,
  },
});
