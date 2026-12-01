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

/**
 * Text in `main` that sits past the window edge. The only exemption is a
 * deliberate horizontal scroller: an ancestor that scrolls sideways
 * (overflow-x auto or scroll) AND is marked as a scroller: a tab list
 * (role "tablist"), the shell's group tabs (data-scroll "tabs"), or a
 * focusable scrollable region (role "region", tabindex 0, as the talent
 * tables are). A clipped parent (overflow hidden) is never exempt: clipped
 * text is the fault.
 * Runs in the page, so it is passed to page.evaluate as a function.
 */
const PAST_EDGE = (): string[] => {
  const out: string[] = [];
  const win = window.innerWidth;
  const strip = (el: Element): boolean => {
    for (let a: Element | null = el.parentElement; a !== null &&
      a.tagName !== "MAIN"; a = a.parentElement) {
      const o = getComputedStyle(a).overflowX;
      if ((o === "auto" || o === "scroll") &&
        (a.getAttribute("role") === "tablist" ||
          a.getAttribute("data-scroll") === "tabs" ||
          (a.getAttribute("role") === "region" &&
            a.getAttribute("tabindex") === "0"))) return true;
    }
    return false;
  };
  for (const el of document.querySelectorAll("main p, main li, " +
    "main h1, main h2, main h3, main label, main td, main th, " +
    "main button, main a, main span")) {
    const text = (el.textContent ?? "").trim();
    if (text === "" || (el as HTMLElement).offsetParent === null) continue;
    if (strip(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > win + 1 || r.left < -1)) {
      out.push(`${text.slice(0, 40)} [${Math.round(r.left)}..` +
        `${Math.round(r.right)}]`);
    }
  }
  return out;
};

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
      expect(await page.evaluate(PAST_EDGE),
        `${name}: text past the window edge`).toEqual([]);
    }
  });

test("the edge check still fails on Arabic text clipped by an " +
  "overflow hidden parent", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /العربية/ }).click();
  await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
  await go(page, "#/perf-extras");
  await expect(page.locator("main h1").first()).toBeVisible();
  // A clipped box whose text lies past the right edge of the window.
  await page.evaluate(() => {
    const box = document.createElement("div");
    box.setAttribute("data-selftest", "clipped");
    box.style.cssText = "overflow:hidden;width:80px;position:relative";
    const t = document.createElement("span");
    t.textContent = "نص عربي مقطوع داخل حاوية مخفية";
    t.style.cssText = "display:inline-block;position:relative;left:3000px";
    box.append(t);
    document.querySelector("main")!.append(box);
  });
  const found = await page.evaluate(PAST_EDGE);
  expect(found.some((l) => l.startsWith("نص عربي"))).toBe(true);
});
