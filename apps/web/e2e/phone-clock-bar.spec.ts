import { expect, test, type Page } from "@playwright/test";

/**
 * The phone's one-tap clock bar (src/clock/Bars.tsx), at 390 px. On Home
 * it sits directly above the bottom bar; the last line of the page can
 * be scrolled fully above both; its label follows the language; it is
 * not drawn on another person's record; and in the tab order it comes
 * after the page content.
 */
const WIDTH = 390;
const HEIGHT = 844;
const EN_WORDS = ["Log arrival", "Log departure", "Start break", "End break"];

async function open(page: Page, lang: "en" | "ar", hash: string):
  Promise<void> {
  await page.setViewportSize({ width: WIDTH, height: HEIGHT });
  await page.addInitScript((l) => {
    localStorage.setItem("prefs", JSON.stringify({ lang: l, theme: "light" }));
  }, lang);
  await page.goto(`/${hash}`);
  await expect(page.locator(`html[lang=${lang}]`)).toHaveCount(1);
  await expect(page.locator("main h1").first()).toBeVisible();
  // The page settles (entrance motion) before it is measured.
  await page.waitForTimeout(500);
}

/** Scroll to the very end, then measure the bar, the bottom bar and the
 * lowest line of text that is in view (every one, not just the last). */
async function atEnd(page: Page) {
  await page.evaluate(() => window.scrollTo(0, document.documentElement
    .scrollHeight));
  await page.waitForTimeout(200);
  return page.evaluate(() => {
    const bar = document.querySelector("[data-phone-clock]");
    const nav = document.querySelector("nav[data-vt=\"phone\"]");
    const main = document.querySelector("main");
    const atEnd = Math.ceil(scrollY + innerHeight) >=
      document.documentElement.scrollHeight - 1;
    let lowestText = -Infinity;
    for (const el of Array.from(main?.querySelectorAll("*") ?? [])) {
      const own = Array.from(el.childNodes).some((n) =>
        n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim() !== "");
      if (!own) continue;
      // Shown text only: a closed disclosure (the "All priorities" rest)
      // keeps its boxes but not its rendering.
      if (!(el as Element & { checkVisibility(): boolean })
        .checkVisibility()) continue;
      const b = el.getBoundingClientRect();
      if (b.height === 0 || b.top >= innerHeight) continue;
      lowestText = Math.max(lowestText, b.bottom);
    }
    const box = (el: Element | null) => {
      if (el === null) return null;
      const b = el.getBoundingClientRect();
      return { top: b.top, bottom: b.bottom, height: b.height };
    };
    return { atEnd, bar: box(bar), nav: box(nav), lowestText };
  });
}

for (const lang of ["en", "ar"] as const) {
  test(`home in ${lang}: the last line clears the phone clock bar at ` +
    "the end of the page, and the bar sits above the bottom bar",
  async ({ page }) => {
    await open(page, lang, "#/home");
    const m = await atEnd(page);
    expect(m.atEnd, "scrolled to the end").toBe(true);
    expect(m.bar, "phone clock bar on Home").not.toBeNull();
    expect(m.nav, "bottom bar").not.toBeNull();
    const bar = m.bar!;
    const nav = m.nav!;
    expect(bar.height, "bar is a tap target").toBeGreaterThanOrEqual(44);
    expect(bar.bottom, "bar sits above the bottom bar")
      .toBeLessThanOrEqual(nav.top + 0.5);
    expect(m.lowestText, "no text under the bar")
      .toBeLessThanOrEqual(bar.top + 0.5);
  });

  test(`home in ${lang}: the phone clock label is in ${lang}`,
    async ({ page }) => {
      await open(page, lang, "#/home");
      const label = (await page.locator("[data-phone-clock] button")
        .textContent())?.trim() ?? "";
      if (lang === "en") {
        expect(EN_WORDS).toContain(label);
      } else {
        expect(label, "Arabic label").toMatch(/[؀-ۿ]/);
        expect(label, "no English in the Arabic label").not
          .toMatch(/[A-Za-z]/);
      }
    });
}

test("another person's record shows no phone clock bar", async ({ page }) => {
  await open(page, "en", "#/people/emp-017");
  await expect(page.locator("[data-phone-clock]")).toHaveCount(0);
});

test("the phone clock bar comes after the page content in tab order",
  async ({ page }) => {
    await open(page, "en", "#/home");
    const after = await page.evaluate(() => {
      const bar = document.querySelector("[data-phone-clock]");
      const main = document.querySelector("main");
      return bar !== null && main !== null &&
        (main.compareDocumentPosition(bar) &
          Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
    });
    expect(after, "bar follows main in the document").toBe(true);
  });
