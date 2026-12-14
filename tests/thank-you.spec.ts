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
  await form.getByRole("textbox", { name: "About your project" }).fill("Dolor sit amet.");
  await form.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("status")).toHaveText("Message sent.");
  return sent[0];
};

test("an enquiry after a Webinar carries its subject and the Webinar's short name", async ({ page }) => {
  const body = await send(page, "/thank-you?webinar=reading-a-site");

  expect(body.subject).toBe("After-Webinar enquiry");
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
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Upcoming Webinars");
  await expect(section.getByRole("heading", { level: 3 })).toHaveText(["Lorem webinar", "Ipsum webinar", "Dolor webinar", "Amet webinar"]);
  const form = (await page.getByRole("form", { name: "Enquiry" }).boundingBox())!;
  expect((await section.boundingBox())!.y).toBeGreaterThan(form.y + form.height);
});

test("with no upcoming Webinars, the list is absent", async ({ page }) => {
  await page.clock.install({ time: "2100-03-01T00:00:00Z" });
  await page.goto("/thank-you");

  await expect(page.getByText("Upcoming Webinars")).toHaveCount(0);
});

test("the page shows the Prismic headline and lead, a short header, and is noindex", async ({ page }) => {
  await page.goto("/thank-you");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Thanks for joining us.");
  await expect(h1.locator(".dot")).toHaveCSS("color", "rgb(166, 90, 58)"); // --oda-terracotta
  await expect(page.getByText("Lorem ipsum dolor sit amet, consectetur adipiscing elit.")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "See our work" })).toHaveAttribute("href", "/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  await expect(page).toHaveTitle("Fixture thank-you title");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", "Fixture thank-you description.");
});
