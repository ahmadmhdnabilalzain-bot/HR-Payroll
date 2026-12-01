import { expect, test, type Page } from "@playwright/test";

/**
 * Phone width: no sideways scroll. Home, a profile, a list, a record and
 * the pay-run stepper fit the window at 375 and 390 px, in English and
 * Arabic: the document is no wider than the window. Home is also checked
 * with its "All priorities" disclosure open, because a closed one hides
 * its content from the page width until it is opened.
 */
const WIDTHS = [375, 390] as const;
const VIEWS: [string, string][] = [["home", "#/home"],
  ["profile", "#/people/emp-001"], ["list", "#/people"],
  ["record", "#/people/emp-017"], ["stepper", "#/pay-run/review"]];

async function open(page: Page, lang: "en" | "ar", width: number,
  hash: string): Promise<void> {
  await page.setViewportSize({ width, height: 740 });
  await page.addInitScript((l) => {
    localStorage.setItem("prefs", JSON.stringify({ lang: l, theme: "light" }));
  }, lang);
  await page.goto(`/${hash}`);
  await expect(page.locator(`html[lang=${lang}]`)).toHaveCount(1);
  await expect(page.locator("main h1").first()).toBeVisible();
  // The page settles (entrance motion) before it is measured.
  await page.waitForTimeout(500);
}

async function widths(page: Page): Promise<{ doc: number; win: number }> {
  return page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: document.documentElement.clientWidth,
  }));
}

for (const width of WIDTHS) {
  for (const lang of ["en", "ar"] as const) {
    for (const [name, hash] of VIEWS) {
      test(`${name} at ${width} px in ${lang}: no sideways scroll`,
        async ({ page }) => {
          await open(page, lang, width, hash);
          const w = await widths(page);
          expect(w.doc, `${name} ${width} ${lang}`).toBeLessThanOrEqual(w.win);
        });
    }
    test(`home with the rest open at ${width} px in ${lang}: no sideways ` +
      "scroll", async ({ page }) => {
      await open(page, lang, width, "#/home");
      await page.locator("details#all-priorities > summary").click();
      await page.waitForTimeout(500);
      const w = await widths(page);
      expect(w.doc, `home rest ${width} ${lang}`).toBeLessThanOrEqual(w.win);
    });
  }
}
