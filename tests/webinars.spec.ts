import { expect, test, type Page } from "@playwright/test";

// Fixture Webinars slice, in Prismic order (start times in UTC):
// Dolor 2100-01-01 03:30 (9:00 am IST on 1 Jan; still 31 Dec in New York), Past 2020-06-01 (past at build),
// Lorem 2099-12-20 05:30 (sold out), Amet 2100-02-01 13:00 (sold out), Ipsum 2099-12-31 13:00 (6:30 pm IST, ₹999).
// The site is built now and visited with a fake clock in December 2099, from New York.
test.use({ timezoneId: "America/New_York" });
test.beforeEach(({ page }) => page.route("https://images.prismic.io/**", (r) => r.abort()));

const visitAt = async (page: Page, time: string) => {
  await page.clock.install({ time });
  await page.goto("/");
};
const section = (page: Page) => page.locator("section#webinars");
const row = (page: Page, title: string) => section(page).getByRole("listitem").filter({ has: page.getByRole("heading", { name: title }) });
const nextLine = (page: Page) => page.locator("#next-webinar");

test("upcoming Webinars list in start order; one past at build time is absent", async ({ page }) => {
  await visitAt(page, "2099-12-15T00:00:00Z");

  await expect(section(page).getByRole("heading", { level: 3 })).toHaveText(["Lorem webinar", "Ipsum webinar", "Dolor webinar", "Amet webinar"]);
  await expect(page.getByText("Past webinar")).toHaveCount(0);
});

test("a Webinar is removed once the clock passes its start", async ({ page }) => {
  await visitAt(page, "2099-12-20T05:29:00Z");
  await expect(row(page, "Lorem webinar")).toHaveCount(1);

  await page.clock.fastForward("02:00");
  await expect(row(page, "Lorem webinar")).toHaveCount(0);
  await expect(row(page, "Ipsum webinar")).toHaveCount(1);
});

test("with no upcoming Webinars, the section, its menu link and the Next Webinar line are absent", async ({ page }) => {
  await visitAt(page, "2100-03-01T00:00:00Z");

  await expect(section(page)).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Webinars" })).toHaveCount(0);
  await expect(nextLine(page)).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Contact" })).toHaveCount(1);
});

test("the Next Webinar line skips a sold-out first Webinar", async ({ page }) => {
  await visitAt(page, "2099-12-15T00:00:00Z");

  await expect(nextLine(page)).toContainText("Next Webinar");
  await expect(nextLine(page)).toContainText("Thu, 31 Dec, 6:30 pm IST");
  await expect(nextLine(page)).toContainText("Ipsum webinar · ₹999");
  await expect(nextLine(page).getByRole("link", { name: "Book", exact: true })).toHaveAttribute("href", "https://webinar.gg/webinar-page/ipsum");
  await expect(nextLine(page).getByRole("link", { name: "All Webinars" })).toHaveAttribute("href", "#webinars");
});

test("the Next Webinar line moves on when its Webinar starts, and hides when only sold-out ones are left", async ({ page }) => {
  await visitAt(page, "2099-12-31T12:59:00Z");
  await expect(nextLine(page)).toContainText("Ipsum webinar · ₹999");

  await page.clock.fastForward("02:00");
  await expect(nextLine(page)).toContainText("Dolor webinar · ₹1,25,000");
  await expect(nextLine(page).getByRole("link", { name: "Book", exact: true })).toHaveAttribute("href", "https://webinar.gg/webinar-page/dolor");
  await expect(nextLine(page)).toContainText("Fri, 1 Jan, 2100, 9:00 am IST");

  await page.clock.fastForward("15:00:00");
  await expect(nextLine(page)).toHaveCount(0);
  await expect(row(page, "Amet webinar")).toHaveCount(1);
});

test("times show in IST from New York; the year appears only across a year boundary; prices group en-IN", async ({ page }) => {
  await visitAt(page, "2099-12-15T00:00:00Z");

  await expect(row(page, "Ipsum webinar")).toContainText("Thu, 31 Dec 6:30 pm IST");
  await expect(row(page, "Ipsum webinar")).not.toContainText("2099");
  await expect(row(page, "Ipsum webinar").locator(".meta")).toHaveText("90 min");
  await expect(row(page, "Ipsum webinar").locator(".price")).toHaveText("₹999");
  await expect(row(page, "Dolor webinar")).toContainText("Fri, 1 Jan, 2100 9:00 am IST");
  await expect(row(page, "Dolor webinar").locator(".meta")).toHaveText("120 min");
  await expect(row(page, "Dolor webinar").locator(".price")).toHaveText("₹1,25,000");
});

test("a sold-out row has no link and shows Sold out; a bookable row links to its booking page", async ({ page }) => {
  await visitAt(page, "2099-12-15T00:00:00Z");

  await expect(row(page, "Lorem webinar").getByRole("link")).toHaveCount(0);
  await expect(row(page, "Lorem webinar")).toContainText("Sold out");
  await expect(row(page, "Ipsum webinar").getByRole("link", { name: "Book Ipsum webinar" })).toHaveAttribute("href", "https://webinar.gg/webinar-page/ipsum");
  await expect(row(page, "Ipsum webinar").locator(".act")).toContainText("₹999");
  await expect(row(page, "Ipsum webinar")).not.toContainText("Sold out");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a row puts its date, price and Book button on the top line", async ({ page }) => {
    await visitAt(page, "2099-12-15T00:00:00Z");
    const r = row(page, "Ipsum webinar");
    const day = (await r.getByText("Thu, 31 Dec").boundingBox())!;
    const link = (await r.getByRole("link").boundingBox())!;
    const title = (await r.getByRole("heading").boundingBox())!;

    // The button is taller than the date, so compare their middles.
    expect(Math.abs(day.y + day.height / 2 - (link.y + link.height / 2))).toBeLessThan(8);
    expect(title.y).toBeGreaterThan(day.y + day.height - 1);
  });
});
