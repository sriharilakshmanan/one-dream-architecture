import { expect, test, type Page } from "@playwright/test";

const WEB3FORMS = "https://api.web3forms.com/submit";

// No test may reach the real Web3Forms: unrouted calls fail.
test.beforeEach(async ({ page }) => {
  await page.route(WEB3FORMS, (route) => route.abort());
});

test("the Contact section shows the title and ways to reach the Firm, Instagram included, from Prismic", async ({ page }) => {
  await page.goto("/");
  const contact = page.locator("#contact");

  await expect(contact.getByRole("heading", { level: 2 })).toHaveText("Lorem ipsum dolor sit.");
  await expect(contact).toContainText("Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore.");
  await expect(contact.getByRole("link", { name: "lorem@example.com" })).toHaveAttribute("href", "mailto:lorem@example.com");
  await expect(contact.getByRole("link", { name: "+91 00000 00001" })).toHaveAttribute("href", "tel:+910000000001");
  await expect(contact.getByRole("link", { name: "Message us on WhatsApp" }).first()).toHaveAttribute("href", "https://wa.me/910000000002");
  await expect(contact.getByText("Address", { exact: true })).toBeVisible();
  await expect(contact).toContainText("Lorem ipsum 12, Dolor 600001");
  await expect(contact.getByRole("link", { name: "Instagram" })).toHaveAttribute("href", "https://www.instagram.com/instagram/");
});

const enquiryForm = (page: Page) => {
  const form = page.getByRole("form", { name: "Enquiry" });
  return {
    form,
    projectTypes: form.getByRole("group", { name: "What do you need help with?" }),
    name: form.getByRole("textbox", { name: "Name" }),
    email: form.getByRole("textbox", { name: "Email" }),
    phone: form.getByRole("textbox", { name: "Phone" }),
    location: form.getByRole("textbox", { name: "Location" }),
    message: form.getByRole("textbox", { name: "About your project" }),
    send: form.getByRole("button", { name: /^Send/ }),
  };
};

test("sending an empty form names each missing field and focuses the first", async ({ page }) => {
  await page.goto("/");
  const f = enquiryForm(page);

  await f.send.click();

  await expect(f.projectTypes).toHaveAccessibleDescription("Choose what you need help with.");
  await expect(f.form.getByRole("radio", { name: "Whole project (A to Z)" })).toBeFocused();
  await expect(f.name).toHaveAccessibleDescription("Enter your name.");
  await expect(f.name).toHaveAttribute("aria-invalid", "true");
  await expect(f.email).toHaveAccessibleDescription("Enter an email we can reply to, like name@example.com.");
  await expect(f.email).toHaveAttribute("aria-invalid", "true");
  await expect(f.location).toHaveAccessibleDescription("Enter your district, state or country.");
  await expect(f.location).toHaveAttribute("aria-invalid", "true");
  await expect(f.message).toHaveAccessibleDescription("Tell us a little about the project.");
  await expect(f.message).toHaveAttribute("aria-invalid", "true");
  await expect(f.phone).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("status")).toHaveText("Some fields need attention.");
});

test("after a failed send, messages update as the visitor types", async ({ page }) => {
  await page.goto("/");
  const f = enquiryForm(page);
  await f.send.click();

  await f.name.fill("Lorem");
  await expect(f.name).toHaveAttribute("aria-invalid", "false");
  await expect(f.name).toHaveAccessibleDescription("");

  await f.email.fill("lorem@");
  await expect(f.email).toHaveAccessibleDescription("That email looks incomplete. Check it, like name@example.com.");

  await f.form.getByRole("radio", { name: "Interiors" }).check();
  await expect(f.projectTypes).toHaveAccessibleDescription("");
});

const draft = {
  project_type: "Architecture",
  name: "Lorem Ipsum",
  email: "lorem@example.com",
  phone: "+91 00000 00003",
  location: "Chennai",
  message: "Dolor sit amet, consectetur adipiscing elit.",
};

const fillDraft = async (page: Page) => {
  const f = enquiryForm(page);
  await f.form.getByRole("radio", { name: draft.project_type }).check();
  await f.name.fill(draft.name);
  await f.email.fill(draft.email);
  await f.phone.fill(draft.phone);
  await f.location.fill(draft.location);
  await f.message.fill(draft.message);
  return f;
};

test("a valid enquiry is sent to Web3Forms as JSON and confirmed", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  const sent: unknown[] = [];
  await page.route(WEB3FORMS, async (route) => {
    sent.push(route.request().postDataJSON());
    await held;
    await route.fulfill({ json: { success: true, message: "Email sent successfully!" } });
  });
  await page.goto("/");
  const f = await fillDraft(page);

  await f.send.click();
  await expect(f.send).toBeDisabled();
  await expect(f.send).toHaveText("Sending…");
  release();

  await expect(page.getByRole("heading", { name: "Thanks, Lorem. Your message is with us." })).toBeVisible();
  await expect(page.getByText("We’ll reply by email or phone, using the details you gave: lorem@example.com, +91 00000 00003.")).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("Message sent.");
  await expect(f.form).toBeHidden();
  expect(sent).toEqual([
    {
      access_key: "00000000-0000-4000-8000-000000000001",
      subject: "Enquiry from the website",
      ...draft,
    },
  ]);
});

test("a failed send keeps everything typed and offers email and WhatsApp", async ({ page }) => {
  await page.route(WEB3FORMS, (route) => route.fulfill({ status: 429, json: { success: false, message: "Too many requests" } }));
  await page.goto("/");
  const f = await fillDraft(page);

  await f.send.click();

  const failure = page.getByText("Your message didn’t send.", { exact: true }).locator("..");
  await expect(failure).toBeVisible();
  await expect(failure.getByRole("link", { name: "lorem@example.com" })).toHaveAttribute("href", "mailto:lorem@example.com");
  await expect(failure.getByRole("link", { name: "message us on WhatsApp" })).toHaveAttribute("href", "https://wa.me/910000000002");
  await expect(page.getByRole("status")).toHaveText("Your message didn’t send. Everything you typed is still here.");
  await expect(f.form.getByRole("radio", { name: draft.project_type })).toBeChecked();
  await expect(f.name).toHaveValue(draft.name);
  await expect(f.email).toHaveValue(draft.email);
  await expect(f.phone).toHaveValue(draft.phone);
  await expect(f.location).toHaveValue(draft.location);
  await expect(f.message).toHaveValue(draft.message);
  await expect(f.send).toBeEnabled();
  await expect(f.send).toHaveText("Send");
});

test("with the honeypot ticked, nothing is sent", async ({ page }) => {
  let requests = 0;
  await page.route(WEB3FORMS, (route) => (requests++, route.abort()));
  await page.goto("/");
  const f = await fillDraft(page);

  await f.form.locator("input[name=botcheck]").evaluate((box: HTMLInputElement) => (box.checked = true)); // as a bot filling every field would
  await f.send.click();

  await expect(f.send).toHaveText("Send");
  await page.waitForTimeout(500);
  expect(requests).toBe(0);
});

test("the line under Send links to the privacy policy", async ({ page }) => {
  await page.goto("/");
  await expect(enquiryForm(page).form.getByRole("link", { name: "privacy policy" })).toHaveAttribute("href", "/privacy-policy");
});
