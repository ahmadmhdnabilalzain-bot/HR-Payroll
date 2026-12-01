import { expect, test, type Page } from "@playwright/test";

/* Arabic on the performance pages (`#/perf-*`), with all four extras
 * switched on by HR. Arabic lines must wrap inside the screen at the
 * phone width (360 px, the phone project) and at the desktop width: no
 * sideways scroll on the page, and no text box that runs past the edge
 * of the window. Runs on the desktop and phone projects. */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const PAGES: [string, string][] = [
  ["extras", "#/perf-extras"],
  ["pip", "#/perf-pip"],
  ["feedback", "#/perf-feedback"],
  ["feedback give", "#/perf-feedback/give"],
  ["competency", "#/perf-competency"],
  ["competency assess", "#/perf-competency/assess"],
  ["values", "#/perf-values"],
  ["values manage", "#/perf-values/manage"],
];

async function switchOn(page: Page, id: string): Promise<void> {
  await go(page, "#/perf-extras");
  const row = page.locator(`[data-feature="${id}"]`);
  await expect(row).toBeVisible();
  if (await row.getByRole("button", { name: "Switch on" }).count()) {
    await row.getByRole("button", { name: "Switch on" }).click();
  }
  await expect(row).toContainText("On");
}

test("performance pages in Arabic: lines wrap inside the screen",
  async ({ page }) => {
    await page.goto("/");
    for (const id of ["pip", "feedback", "competency", "values"]) {
      await switchOn(page, id);
    }
    await page.getByRole("button", { name: /العربية/ }).click();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
    for (const [name, hash] of PAGES) {
      await go(page, hash);
      await expect(page.locator("main h1").first()).toBeVisible();
      await page.waitForTimeout(300);
      const wide = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        win: window.innerWidth }));
      expect(wide.doc, `${name} scrolls sideways`)
        .toBeLessThanOrEqual(wide.win + 1);
      // Every visible text box in the main column sits inside the window.
      const past = await page.evaluate(() => {
        const out: string[] = [];
        const win = window.innerWidth;
        for (const el of document.querySelectorAll("main p, main li, " +
          "main h1, main h2, main h3, main label, main td, main th, " +
          "main button, main a")) {
          const text = (el.textContent ?? "").trim();
          if (text === "" || (el as HTMLElement).offsetParent === null) {
            continue;
          }
          // A chip inside a horizontal strip (overflow scrolls or clips)
          // is off the edge by design; only text outside such a strip
          // counts as a layout fault.
          let inStrip = false;
          for (let a: Element | null = el.parentElement; a !== null &&
            a.tagName !== "MAIN"; a = a.parentElement) {
            const o = getComputedStyle(a).overflowX;
            if (o === "auto" || o === "scroll" || o === "hidden") {
              inStrip = true;
              break;
            }
          }
          if (inStrip) continue;
          const r = el.getBoundingClientRect();
          if (r.width > 0 && (r.right > win + 1 || r.left < -1)) {
            out.push(`${text.slice(0, 40)} [${Math.round(r.left)}..` +
              `${Math.round(r.right)}]`);
          }
        }
        return out;
      });
      expect(past, `${name}: text past the window edge`).toEqual([]);
    }
  });
