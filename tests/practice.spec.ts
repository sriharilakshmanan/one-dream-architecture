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

test("About hides credentials with no value, and the whole line when none have one", async ({ page }) => {
  await page.goto("/");

  const about = page.locator("section#about");
  await expect(about).toContainText("Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.");
  await expect(about.locator(".creds > *")).toHaveText(["Lorem reg. CA/0000/00000", "Dolor completed 12"]);
  await expect(about).not.toContainText("Ipsum since");
  await expect(page.locator("section#about-2")).toBeVisible();
  await expect(page.locator("section#about-2 .creds")).toHaveCount(0);
});

test("About shows each team member's photo, name and role", async ({ page }) => {
  await page.goto("/");

  const team = page.locator("section#about figure");
  await expect(team.getByRole("heading", { level: 3 })).toHaveText(["Lorem Ipsum", "Consectetur Elit"]);
  await expect(team.first()).toContainText("Dolor, sit amet");
  await expect(team.first().getByRole("img", { name: "Portrait of Lorem Ipsum" })).toHaveAttribute("src", /^https:\/\/images\.prismic\.io\//);
  await expect(team.nth(1).getByRole("img")).toHaveCount(0);
});

test("each Testimonial shows its quote and attribution", async ({ page }) => {
  await page.goto("/");

  const quotes = page.locator("section#clients figure");
  await expect(quotes.locator("blockquote")).toHaveText([
    "“Lorem ipsum dolor sit amet, consectetur adipiscing elit.”",
    "“Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.”",
  ]);
  await expect(quotes.locator("figcaption")).toHaveText(["Homeowner, Dolor House", "Client, Magna Studio"]);
});
