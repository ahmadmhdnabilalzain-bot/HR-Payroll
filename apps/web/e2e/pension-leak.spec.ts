import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { leakRoutes } from "./leak-routes";
import { switchPensionExtrasOn } from "./pension-extras-helpers";

/**
 * With "Hide amounts" on, the pension screens show no figure: the
 * pension report with its journal table, the Pension and DEWS settings
 * and the Pension records, the Journals page with the waiting pension
 * journal, and a UAE national's payslip. Walks the HR routes of
 * e2e/leak-routes.d at 1440 x 900 (desktop only), as leak-scan does.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const PAYSLIP = "#/people/emp-001/payslip";
const JOURNALS = "#/ledger/journals";
const PENSION_PREFIXES = ["#/reports/pension", "#/intel/pension",
  "#/people/papers/pension"];
const FIRST_INSURED = "On or after 31 October 2023 " +
  "(Decree-Law 57, 11%)";

/** All text a viewer or a screen reader could read right now. */
async function visibleText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [document.title, document.body.innerText];
    const attrs = ["aria-label", "title", "alt", "placeholder",
      "aria-valuetext", "aria-description", "data-tip", "data-label"];
    for (const el of document.querySelectorAll("*")) {
      for (const a of attrs) {
        const v = el.getAttribute(a);
        if (v) out.push(v);
      }
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
        || el instanceof HTMLSelectElement) out.push(el.value);
      if (el instanceof SVGElement) {
        const t = el.textContent;
        if (t && el.children.length === 0) out.push(t);
      }
    }
    return out;
  });
}

async function leaks(page: Page, where: string): Promise<string[]> {
  const found = new Set<string>();
  for (const text of await visibleText(page)) {
    for (const [rule, hit] of findMoney(text)) {
      const at = text.indexOf(hit);
      const ctx = text.slice(Math.max(0, at - 30), at + hit.length + 20)
        .replace(/\s+/g, " ");
      found.add(`${where} [${rule}] "${hit}" in "${ctx}"`);
    }
  }
  return [...found];
}

/** Turns Compute pension on, sets the sample's emirate and first-insured
 * date (as pension-dews does) so the journal has lines. */
async function computeSample(page: Page): Promise<void> {
  await go(page, "#/paypolicy");
  await page.getByRole("checkbox", { name: /Compute pension/ }).check();
  await page.getByRole("button", { name: "Save pension settings" })
    .click();
  await go(page, "#/intel/pension");
  const emirates = page.getByLabel(/^Emirate of /);
  for (let i = 0; i < await emirates.count(); i++) {
    await emirates.nth(i).selectOption({ label: "Sharjah" });
  }
  const firsts = page.getByLabel(/^First insured: /);
  for (let i = 0; i < await firsts.count(); i++) {
    await firsts.nth(i).selectOption({ label: FIRST_INSURED });
  }
  await expect(page.getByText("Computed, as we read it").first())
    .toBeVisible();
}

/** Presses Hide amounts and checks that it is on. */
async function hideAmounts(page: Page): Promise<void> {
  const hide = page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first();
  if ((await hide.getAttribute("aria-pressed")) !== "true") {
    await hide.click();
  }
  await expect(hide).toHaveAttribute("aria-pressed", "true");
}

test("no amount shows while hidden on the pension screens",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "1440 x 900 only");
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await switchPensionExtrasOn(page);

    await computeSample(page);
    await go(page, "#/reports/pension-contributions");
    await page.getByRole("button", { name: "Prepare pension journal" })
      .click();
    await expect(page.locator("section[data-pension-journal] table"))
      .toBeVisible();
    await hideAmounts(page);

    const hr = leakRoutes().hr ?? [];
    const routes = [...new Set([
      ...hr.filter((r) => PENSION_PREFIXES.some((p) => r.startsWith(p))),
      JOURNALS,
      PAYSLIP,
    ])];
    expect(routes.length).toBeGreaterThan(0);

    const bad: string[] = [];
    for (const hash of routes) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      bad.push(...await leaks(page, `hr ${hash}`));
    }
    expect([...new Set(bad)]).toEqual([]);
  });
