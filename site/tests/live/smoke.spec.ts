import { expect, test } from "@playwright/test";

/** Two languages, same checks. The headings are the live ones. */
const PAGES = [
  { name: "English", path: "/", lang: "en", dir: "ltr" },
  { name: "Arabic", path: "/ar/", lang: "ar", dir: "rtl" },
] as const;

for (const { name, path, lang, dir } of PAGES) {
  test.describe(name, () => {
    test("the home page loads with one heading and the right language", async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("html")).toHaveAttribute("dir", dir);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
    });

    test("a module link opens that module's panel", async ({ page }) => {
      await page.goto(`${path}#module-payroll`);
      const shown = page.locator(".tiles .panel:visible");
      await expect(shown).toHaveAttribute("id", "module-payroll");
    });

    test("the form refuses a send without consent, and sends nothing", async ({ page }) => {
      // Safety net: if the page ever tried to post, the request is dropped.
      const posts: string[] = [];
      await page.route("**/api/contact", (route) => {
        posts.push(route.request().method());
        return route.abort();
      });
      await page.goto(path);
      const form = page.locator("form[data-contact]");
      await form.locator("#c-name").fill("Live check");
      await form.locator("#c-email").fill("live-check@example.invalid");
      await form.locator("#c-message").fill("Smoke check. Consent left unticked.");
      await expect(form.locator("#c-consent")).not.toBeChecked();
      await form.locator("button").click();
      await expect(form.locator("#c-consent")).toHaveAttribute("aria-invalid", "true");
      await expect(form.locator("#c-consent-error")).toBeVisible();
      expect(posts).toEqual([]);
    });
  });
}
