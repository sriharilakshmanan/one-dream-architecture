import { expect, test } from "@playwright/test";

test("the footer's Privacy Policy link opens the policy document from Prismic", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy Policy" }).click();
  await expect(page).toHaveURL("/privacy-policy");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText("Privacy Policy.");
  await expect(h1.locator(".dot")).toHaveCSS("color", "rgb(166, 90, 58)"); // --oda-terracotta

  const article = page.getByRole("article");
  await expect(article.getByRole("heading", { level: 2, name: "Lorem ipsum dolor." })).toBeVisible();
  await expect(article).toContainText("Sed ut perspiciatis unde omnis iste natus error sit voluptatem.");
  await expect(article.getByRole("listitem")).toHaveText(["Ut enim ad minima veniam.", "Quis autem vel eum iure."]);
  await expect(article.getByRole("link", { name: "lorem@example.com" })).toHaveAttribute("href", "mailto:lorem@example.com");
});

test("the privacy page has the short header back home, and the footer", async ({ page }) => {
  await page.goto("/privacy-policy");

  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "One Dream Architecture, home" })).toHaveAttribute("href", "/");
  await expect(header.getByRole("link", { name: "See our work" })).toHaveAttribute("href", "/#projects");
  await expect(page.getByRole("contentinfo")).toContainText("One Dream Architecture · Chennai");
});
