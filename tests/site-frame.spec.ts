import { expect, test } from "@playwright/test";

// The fixture's headline ends in italics ("eiusmod." is <em>), and has commas that stay plain.
test("the hero headline comes from Prismic and ends in a terracotta full stop", async ({ page }) => {
  await page.goto("/");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod.");

  const dot = h1.locator(".dot");
  await expect(dot).toHaveCount(1);
  await expect(dot).toHaveText(".");
  await expect(dot).toHaveCSS("color", "rgb(166, 90, 58)"); // --oda-terracotta
  await expect(h1).toHaveCSS("font-family", /Outfit/);
});

// Project photos are the exception: they come from Prismic's imgix CDN by design.
test("the page loads everything but Project photos, fonts included, from its own origin", async ({ page, baseURL }) => {
  await page.route("https://images.prismic.io/**", (r) => r.abort());
  const elsewhere: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(baseURL!) && !r.url().startsWith("https://images.prismic.io/")) elsewhere.push(r.url());
  });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  expect(elsewhere).toEqual([]);
});

test("the header, hero button and footer frame the page", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("banner").getByRole("img", { name: "One Dream Architecture" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start a project" })).toHaveAttribute("href", "#contact");

  const footer = page.getByRole("contentinfo");
  await expect(footer).toContainText("One Dream Architecture · Chennai");
  await expect(footer.getByRole("link", { name: "Instagram" })).toHaveCount(0); // Instagram lives in Contact
  await expect(footer.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy-policy");
});

// The header stays on screen; once the hero's Start a project scrolls away, the header shows its own.
for (const [name, viewport] of [["wide", { width: 1280, height: 800 }], ["phone", { width: 360, height: 740 }]] as const) {
  test.describe(`on a ${name} screen`, () => {
    test.use({ viewport });

    test("the header takes over Start a project after the hero's scrolls away", async ({ page }) => {
      await page.goto("/");
      const header = page.getByRole("banner");
      const cta = header.getByRole("link", { name: "Start a project" });
      await expect(cta).toBeHidden();

      // The moment the hero's button is fully under the header, the header's appears.
      const heroCta = page.locator(".hero").getByRole("link", { name: "Start a project" });
      const { y, height } = (await heroCta.boundingBox())!;
      const headerHeight = (await header.boundingBox())!.height;
      await page.evaluate((to) => scrollTo(0, to), y + height - headerHeight + 2);
      await expect(cta).toBeVisible();
      await expect(cta).toHaveAttribute("href", "#contact");
      expect((await header.boundingBox())!.y).toBe(0);
      if (name === "wide") await expect(header.getByRole("link", { name: "Contact", exact: true })).toBeHidden();
      // On a phone the Lockup closes to the Mark, so the button and Menu fit.
      if (name === "phone") expect((await cta.boundingBox())!.x + (await cta.boundingBox())!.width).toBeLessThanOrEqual(360 - 16);

      await page.evaluate(() => scrollTo(0, 0));
      await expect(cta).toBeHidden();
    });
  });
}
