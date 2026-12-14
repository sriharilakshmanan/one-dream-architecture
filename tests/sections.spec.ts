import { expect, test } from "@playwright/test";

// Fixture slices, in order: Projects "Lorem" (shown), Projects "Hidden" (show on page off), Contact "Hidden" (show on page off), Contact (shown), Projects "Ipsum" (shown),
// then Services, About, About "Amet", Clients and Webinars (all shown).
// Project photos live on Prismic's image CDN; tests don't fetch them.
test.beforeEach(({ page }) => page.route("https://images.prismic.io/**", (r) => r.abort()));

test("visible slices render in Prismic order; a slice with show on page off is absent", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("main > section[id]").getByRole("heading", { level: 2 })).toHaveText(["Lorem", "Lorem ipsum dolor sit.", "Ipsum", "Dolor sit amet, consectetur.", "About", "Amet", "Clients", "Webinars"]);
  await expect(page.getByText("Hidden")).toHaveCount(0);
});

test("a section title keeps its light words and ends in the terracotta full stop; the menu still uses the label", async ({ page }) => {
  await page.goto("/");

  const h2 = page.locator("#services > h2");
  await expect(h2.locator("em")).toHaveText("sit amet,");
  await expect(h2.locator(".dot")).toHaveText(".");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Services" })).toHaveAttribute("href", "#services");
});

test("the menu lists the visible slices in page order and links to their sections", async ({ page }) => {
  await page.goto("/");

  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  await expect(nav.getByRole("link")).toHaveText(["Lorem", "Contact", "Ipsum", "Services", "About", "Amet", "Clients", "Webinars"]);
  for (const link of await nav.getByRole("link").all()) {
    const id = (await link.getAttribute("href"))!.slice(1);
    await expect(page.locator(`section[id="${id}"]`)).toHaveCount(1);
  }
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Menu opens the sheet; Esc, tapping outside, Close and following a link close it", async ({ page }) => {
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu" });
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav).toBeHidden();

    await menu.click();
    await expect(nav).toBeVisible();
    const box = (await nav.getByRole("link", { name: "Lorem" }).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();

    await menu.click();
    await page.mouse.click(195, 800);
    await expect(nav).toBeHidden();

    await menu.click();
    await nav.getByRole("button", { name: "Close" }).click();
    await expect(nav).toBeHidden();

    await menu.click();
    await nav.getByRole("link", { name: "Ipsum" }).click();
    await expect(nav).toBeHidden();
    await expect(page).toHaveURL(/#projects-2$/);
  });

  test("every Project runs full width with no offset", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("main > section[id]").first();
    const width = (await section.boundingBox())!.width;
    for (const project of await section.locator("article").all()) {
      expect((await project.boundingBox())!.width).toBe(width);
    }
  });

  test("Projects come four at a time: the next one peeks in, faded, and View more shows four more", async ({ page }) => {
    await page.goto("/");
    const section = page.locator("#projects-2");
    const more = section.getByRole("button", { name: "View more" });
    const shown = section.locator("article:not([inert])");

    await expect(shown).toHaveCount(4);
    await expect(section.locator("article:visible")).toHaveCount(5);
    await more.click();
    await expect(shown).toHaveCount(8);
    await expect(section.locator("article").nth(4)).toBeFocused();
    await more.click();
    await expect(shown).toHaveCount(10);
    await expect(more).toBeHidden();
  });
});

test("a Project shows its photo, name, place · year and description", async ({ page }) => {
  await page.goto("/");

  const project = page.locator("article").filter({ has: page.getByRole("heading", { name: "Dolor House" }) });
  await expect(project).toContainText("Sit Amet, Chennai · 2025");
  await expect(project).toContainText("Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.");
  await expect(project).not.toContainText("Our work");

  const img = project.getByRole("img", { name: "Lorem courtyard at dusk" });
  await expect(img).toHaveAttribute("src", /^https:\/\/images\.prismic\.io\//);
  const srcset = (await img.getAttribute("srcset"))!;
  expect(srcset.split(",").length).toBeGreaterThanOrEqual(3);
  expect(srcset).toMatch(/^https:\/\/images\.prismic\.io\/\S+width=640 640w,/);
});

test("landscape photos run full width; others at 62%, alternating left and right", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("main > section[id]").first();
  const s = (await section.boundingBox())!;
  const [portrait, square, landscape] = await Promise.all(
    (await section.locator("article").all()).map(async (a) => (await a.boundingBox())!),
  );

  expect(portrait.width).toBeCloseTo(s.width * 0.62, 0);
  expect(portrait.x).toBeCloseTo(s.x, 0);
  expect(square.width).toBeCloseTo(s.width * 0.62, 0);
  expect(square.x + square.width).toBeCloseTo(s.x + s.width, 0);
  expect(landscape.width).toBeCloseTo(s.width, 0);
});

test("wide screens show every Project, with no View more", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#projects-2");
  await expect(section.locator("article:visible:not([inert])")).toHaveCount(10);
  await expect(section.getByRole("button", { name: "View more" })).toBeHidden();
});

test("the header switches to the Menu button below 860px", async ({ page }) => {
  await page.setViewportSize({ width: 859, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();

  await page.setViewportSize({ width: 860, height: 800 });
  await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
});

test("a Project with several photos shows them in a carousel; one with a single photo has no controls", async ({ page }) => {
  await page.goto("/");
  const photos = page.getByRole("region", { name: "Dolor House photos" });
  await expect(photos.getByRole("img")).toHaveCount(3);
  const [prev, next] = [photos.getByRole("button", { name: "Previous" }), photos.getByRole("button", { name: "Next" })];
  await expect(prev).toBeDisabled();
  await next.click();
  await expect(photos).toContainText("2 / 3");
  await next.click();
  await expect(next).toBeDisabled();
  await expect(page.getByRole("region", { name: "Magna Studio photos" }).getByRole("button")).toHaveCount(0);
});
