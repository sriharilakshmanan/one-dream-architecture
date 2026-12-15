import { expect, test, type Page } from "@playwright/test";

const WEB3FORMS = "https://api.web3forms.com/submit";

// Sends a valid enquiry from the page at `path` and returns the JSON body Web3Forms would get.
const send = async (page: Page, path: string) => {
  const sent: Record<string, string>[] = [];
  await page.route(WEB3FORMS, (route) => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({ json: { success: true } });
  });
  await page.goto(path);
  const form = page.getByRole("form", { name: "Enquiry" });
  await form.getByRole("radio", { name: "Architecture" }).check();
  await form.getByRole("textbox", { name: "Name" }).fill("Lorem Ipsum");
  await form.getByRole("textbox", { name: "Email" }).fill("lorem@example.com");
  await form.getByRole("textbox", { name: "Location" }).fill("Chennai");
  await form.getByRole("textbox", { name: "About your project" }).fill("Dolor sit amet.");
  await form.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status")).toHaveText("Message sent.");
  return sent[0];
};

test("an enquiry after a Webinar carries its subject and the Webinar's short name", async ({ page }) => {
  const body = await send(page, "/thank-you?webinar=reading-a-site");

  expect(body.subject).toBe("Enquiry after the webinar");
  expect(body.webinar).toBe("reading-a-site");
});

test("unsafe characters are stripped from the short name", async ({ page }) => {
  const body = await send(page, `/thank-you?webinar=${encodeURIComponent('read<ing>-a_site"2 ')}`);

  expect(body.webinar).toBe("reading-a_site2");
});

test("with no short name, or none left after cleaning, no webinar field is sent", async ({ page }) => {
  expect(await send(page, "/thank-you")).not.toHaveProperty("webinar");
  expect(await send(page, "/thank-you?webinar=%3C%3E")).not.toHaveProperty("webinar");
});

// Fixture Webinars (see webinars.spec.ts): the first upcoming one starts 2099-12-20, the last 2100-02-01.
test("Upcoming Webinars are listed under the form", async ({ page }) => {
  await page.clock.install({ time: "2099-12-15T00:00:00Z" });
  await page.goto("/thank-you?webinar=reading-a-site");

  const section = page.locator("section.webinars");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Upcoming Webinars.");
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(["Lorem webinar", "Ipsum webinar", "Dolor webinar", "Amet webinar"]);
  const form = (await page.getByRole("form", { name: "Enquiry" }).boundingBox())!;
  expect((await section.boundingBox())!.y).toBeGreaterThan(form.y + form.height);
});

test("with no upcoming Webinars, the list is absent", async ({ page }) => {
  await page.clock.install({ time: "2100-03-01T00:00:00Z" });
  await page.goto("/thank-you");

  await expect(page.getByText("Upcoming Webinars")).toHaveCount(0);
});

// The fixture headline is empty, so the default shows.
test("the page shows the default headline, the Prismic lead, a short header, and is noindex", async ({ page }) => {
  await page.goto("/thank-you");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Thanks for joining us.");
  await expect(h1.locator(".dot")).toHaveCSS("color", "rgb(166, 90, 58)"); // --oda-terracotta
  await expect(page.getByText("Lorem ipsum dolor sit amet, consectetur adipiscing elit.")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "See our work" })).toHaveAttribute("href", "/#projects");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page).toHaveTitle("Fixture thank-you title");
});

// The fixture's meta description is empty, so the site-wide default is used.
test("a page without a meta description gets the site-wide default", async ({ page }) => {
  await page.goto("/thank-you");

  const fallback = "One Dream Architecture is a Chennai firm that takes projects from architecture through planning, construction and interiors.";
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", fallback);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", fallback);
});

// The fixture's first Contact slice has show on page off; its details are used all the same.
test("contact details come from the home page's first Contact slice, shown or not", async ({ page }) => {
  await page.route(WEB3FORMS, (route) => route.fulfill({ status: 500, json: { success: false } }));
  await page.goto("/thank-you");

  const contact = page.locator("section.contact");
  await expect(contact.getByRole("link", { name: "ipsum@example.com" }).first()).toHaveAttribute("href", "mailto:ipsum@example.com");
  await expect(contact.getByRole("link", { name: "+91 00000 00004" })).toHaveAttribute("href", "tel:+910000000004");
  await expect(contact.getByRole("link", { name: "Message us on WhatsApp" })).toHaveAttribute("href", "https://wa.me/910000000005");
  await expect(contact).toContainText("Ipsum dolor 34, Amet, 600002");
  await expect(contact.getByRole("link", { name: "Follow us on Instagram" })).toHaveAttribute("href", "https://www.instagram.com/fixture/");

  const form = page.getByRole("form", { name: "Enquiry" });
  await form.getByRole("radio", { name: "Architecture" }).check();
  await form.getByRole("textbox", { name: "Name" }).fill("Lorem Ipsum");
  await form.getByRole("textbox", { name: "Email" }).fill("lorem@example.com");
  await form.getByRole("textbox", { name: "Location" }).fill("Chennai");
  await form.getByRole("textbox", { name: "About your project" }).fill("Dolor sit amet.");
  await form.getByRole("button", { name: "Send" }).click();

  const failure = page.getByText("Your message didn’t send.", { exact: true }).locator("..");
  await expect(failure.getByRole("link", { name: "ipsum@example.com" })).toHaveAttribute("href", "mailto:ipsum@example.com");
  await expect(failure.getByRole("link", { name: "message us on WhatsApp" })).toHaveAttribute("href", "https://wa.me/910000000005");
});

test("the sent confirmation never skips a heading level after the page's h1", async ({ page }) => {
  await send(page, "/thank-you");

  const levels = await page.locator("h1, h2, h3, h4, h5, h6").evaluateAll((hs) =>
    hs.filter((h) => (h as HTMLElement).offsetParent !== null).map((h) => Number(h.tagName[1])),
  );
  levels.forEach((level, i) => expect(level - (levels[i - 1] ?? 0)).toBeLessThanOrEqual(1));
});
