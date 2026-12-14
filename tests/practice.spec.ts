import { expect, test } from "@playwright/test";

// Services, About and Clients slices, from tests/fixtures/homepage.json.
test.beforeEach(({ page }) => page.route("https://images.prismic.io/**", (r) => r.abort()));

test("Services shows its items numbered 01–04 in order", async ({ page }) => {
  await page.goto("/");

  const items = page.locator("section#services li");
  await expect(items.getByRole("heading", { level: 3 })).toHaveText(["Lorem", "Ipsum", "Dolor", "Amet"]);
  await expect(items.locator(".num")).toHaveText(["01", "02", "03", "04"]);
  await expect(items.first()).toContainText("Lorem ipsum dolor sit amet, consectetur adipiscing.");
});

test("About shows its photo, then the description, then credentials, hiding any with no value", async ({ page }) => {
  await page.goto("/");

  const about = page.locator("section#about");
  await expect(about.getByRole("img", { name: "The Lorem studio, Chennai" })).toHaveAttribute("src", /^https:\/\/images\.prismic\.io\//);
  await expect(about).toContainText("Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.");
  await expect(about.locator("dt")).toHaveText(["Lorem reg.", "Dolor completed"]);
  await expect(about.locator("dd")).toHaveText(["CA/0000/00000", "12"]);
  await expect(about).not.toContainText("Ipsum since");
});

test("an About with no photo and no credential values shows only its description", async ({ page }) => {
  await page.goto("/");

  const about = page.locator("section#about-2");
  await expect(about).toBeVisible();
  await expect(about.getByRole("img")).toHaveCount(0);
  await expect(about.locator(".creds")).toHaveCount(0);
});

test("each Testimonial shows its quote and attribution", async ({ page }) => {
  await page.goto("/");

  const quotes = page.locator("section#clients figure");
  await expect(quotes.locator("blockquote")).toHaveText([
    "“Lorem ipsum dolor sit amet, consectetur adipiscing elit.”",
    "“Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.”",
  ]);
  await expect(quotes.locator("figcaption")).toHaveText(["Homeowner, Dolor House", "Client, Magna Studio"]);
  await expect(quotes.first().getByRole("img", { name: "Dolor House owners on their verandah" })).toBeVisible();
  await expect(quotes.nth(1).getByRole("img")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the Testimonials carousel swipes to the last one, with the next peeking in and no visible controls", async ({ page }) => {
    await page.goto("/");
    const clients = page.getByRole("region", { name: "Clients" });
    await clients.scrollIntoViewIfNeeded();
    await expect(clients.getByRole("figure").nth(1)).toBeInViewport({ ratio: 0.05 });
    await expect(clients.getByRole("button")).toHaveCount(2);
    for (const b of await clients.getByRole("button").all()) await expect(b).toBeHidden();
    await expect(clients.locator(".dots")).toBeHidden();
    await clients.locator(".track").evaluate((t) => t.scrollTo({ left: t.scrollWidth }));
    await expect(clients).toContainText("2 / 2");
  });
});
