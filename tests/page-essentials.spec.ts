import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("the home page's title and meta description come from Prismic", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Fixture home title");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Fixture home description.");
});

test("link previews show the page's title and description and the Lockup image", async ({ page, request }) => {
  await page.goto("/");

  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Fixture home title");
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", "Fixture home description.");
  const image = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(image).toBe("https://onedreamarchitecture.com/og.png");
  const res = await request.get(new URL(image!).pathname);
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toBe("image/png");
});

test("the favicon (SVG and PNG) and apple-touch icon are linked and resolve", async ({ page, request }) => {
  await page.goto("/");

  const icons = {
    'link[rel="icon"][type="image/svg+xml"]': "image/svg+xml",
    'link[rel="icon"][type="image/png"]': "image/png",
    'link[rel="apple-touch-icon"]': "image/png",
  };
  for (const [selector, type] of Object.entries(icons)) {
    const href = await page.locator(selector).getAttribute("href");
    const res = await request.get(href!);
    expect(res.ok(), selector).toBe(true);
    expect(res.headers()["content-type"], selector).toBe(type);
  }
});

test("the privacy page has its own title, description and preview image from Prismic", async ({ page }) => {
  await page.goto("/privacy-policy");

  await expect(page).toHaveTitle("Fixture policy title");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Fixture policy description.");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /^https:\/\/images\.prismic\.io\/fixture\/policy-preview\.png/);
});

test("no page sets a cookie, and without a token no analytics script is included", async ({ page, context }) => {
  for (const path of ["/", "/privacy-policy", "/thank-you"]) {
    await page.goto(path);
    await expect(page.locator('script[src*="cloudflareinsights"]')).toHaveCount(0);
  }
  expect(await context.cookies()).toEqual([]);
});

// The suite's webServer also builds the site with a token into dist-analytics (see playwright.config.ts).
test("with a token set, the build includes the Cloudflare Web Analytics script carrying it", async ({ page }) => {
  await page.route("**/*", (route) => route.abort()); // read the built HTML only; load nothing
  await page.setContent(await readFile("dist-analytics/index.html", "utf8"));

  const beacon = page.locator('script[src="https://static.cloudflareinsights.com/beacon.min.js"]');
  await expect(beacon).toHaveAttribute("data-cf-beacon", '{"token":"fixture-token"}');
});

test("a page's preview URL is the clean one Cloudflare serves, without .html or a trailing slash", async ({ page }) => {
  await page.goto("/privacy-policy");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://onedreamarchitecture.com/privacy-policy");

  await page.goto("/");
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", "https://onedreamarchitecture.com/");
});

test("an unknown URL gets the 404 page, kept out of search", async ({ page }) => {
  const res = await page.goto("/no-such-page");

  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found.");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page.getByRole("link", { name: "Go to the home page" })).toHaveAttribute("href", "/");
});

test("robots.txt points to the sitemap, which lists the indexable pages only", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://onedreamarchitecture.com/sitemap-index.xml");

  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toEqual(["https://onedreamarchitecture.com/", "https://onedreamarchitecture.com/privacy-policy"]);
});

test("indexed pages name their clean URL as canonical; noindex pages name none", async ({ page }) => {
  await page.goto("/privacy-policy");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://onedreamarchitecture.com/privacy-policy");

  await page.goto("/no-such-page");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
});

test("the home page describes the firm to search engines with its Prismic contact details", async ({ page }) => {
  await page.goto("/");
  const business = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);

  expect(business).toMatchObject({ "@type": "ProfessionalService", name: "One Dream Architecture", url: "https://onedreamarchitecture.com/" });
  expect(business.telephone).toMatch(/^\+91 00000 0000\d$/);
  // The first Contact slice (hidden here) leaves State and Country empty, so they're left out.
  expect(business.address).toEqual({ "@type": "PostalAddress", streetAddress: "Ipsum dolor 34", addressLocality: "Amet", postalCode: "600002" });
  expect(business.areaServed).toBe("Lorem Dolor");
  // Rows with a mistyped time or no day are left out.
  expect(business.openingHoursSpecification).toEqual([{ "@type": "OpeningHoursSpecification", dayOfWeek: "Monday", opens: "09:00", closes: "18:00" }]);
  expect(business.sameAs).toEqual(["https://www.instagram.com/fixture/", "https://www.linkedin.com/company/fixture"]);
});
