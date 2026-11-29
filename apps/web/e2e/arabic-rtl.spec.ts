import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

/**
 * LEDGER 24ca. Arabic is an option in the top bar, always. This walks
 * Home, People, Pay run and Settings in English and Arabic, light and
 * dark, at the desktop and the phone width (the two projects), and
 * checks, in a real browser where layout exists:
 *  - the language button is visible, with its target's name, even on
 *    the phone;
 *  - `<html dir>` follows the language and is there before React draws
 *    (the saved choice is applied by index.html);
 *  - nothing scrolls sideways (document width within the viewport).
 * With ARABIC_SHOTS=<folder> each view is also saved as a PNG, which is
 * how the layout is looked at by eye.
 */
const SHOTS = process.env["ARABIC_SHOTS"];

const VIEWS: [string, string][] = [["home", "#/home"],
  ["people", "#/people"], ["pay-run", "#/pay-run/review"],
  ["settings", "#/s/setup"]];

async function open(page: Page, lang: "en" | "ar", theme: "light" | "dark",
  hash: string): Promise<void> {
  await page.addInitScript(([l, t]) => {
    localStorage.setItem("prefs", JSON.stringify({ lang: l, theme: t }));
  }, [lang, theme]);
  await page.goto(`/${hash}`);
  await expect(page.locator(`html[lang=${lang}]`)).toHaveCount(1);
  await expect(page.locator("main h1").first()).toBeVisible();
  // The page settles (entrance motion) before it is measured.
  await page.waitForTimeout(500);
}

for (const lang of ["en", "ar"] as const) {
  for (const theme of ["light", "dark"] as const) {
    for (const [name, hash] of VIEWS) {
      test(`${name} in ${lang}, ${theme}: direction, button, no sideways ` +
        "scroll", async ({ page }, info) => {
        await open(page, lang, theme, hash);
        await expect(page.locator("html")).toHaveAttribute("dir",
          lang === "ar" ? "rtl" : "ltr");
        const toggle = page.locator("header button[title*='native speaker'" +
          "], header button[title*='متحدث أصلي']");
        await expect(toggle).toBeVisible();
        await expect(toggle).toHaveText(lang === "ar" ? /^English/
          : /^العربية/);
        const box = await toggle.boundingBox();
        const view = page.viewportSize();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(view!.width);
        const wide = await page.evaluate(() => ({
          doc: document.documentElement.scrollWidth,
          win: window.innerWidth }));
        expect(wide.doc, `${name} ${lang} ${theme}`)
          .toBeLessThanOrEqual(wide.win + 1);
        if (SHOTS !== undefined) {
          mkdirSync(SHOTS, { recursive: true });
          await page.screenshot({ path: join(SHOTS,
            `${name}-${lang}-${theme}-${info.project.name}.png`) });
        }
      });
    }
  }
}

test("the switch works on the page: out to Arabic and back", async (
  { page }) => {
  await page.goto("/#/home");
  await page.getByRole("button", { name: /العربية/ }).click();
  await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
  await page.getByRole("button", { name: /English/ }).click();
  await expect(page.locator("html[lang=en][dir=ltr]")).toHaveCount(1);
});
