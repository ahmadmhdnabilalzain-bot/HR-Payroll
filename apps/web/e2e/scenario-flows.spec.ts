import { expect, test, type Page } from "@playwright/test";
import { PRODUCT_NAME } from "../src/brand";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Scenarios: who sees what, in which language, for which company.
 * Plan and mapping: docs/verification/2026-11-29-scenario-plan.md.
 */
const NET = "933,730.94";
const FILE_HELD = "908,430.94";
const HELD = "25,300.00";
const HEADLINES = [NET, FILE_HELD, HELD, "938,680.94", "19,669.06"];

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const roleAs = async (page: Page, name: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name }).first().click();
};

const main = (page: Page) => page.locator("main");

/** Presses Hide amounts or Show amounts: on the bar on a desktop, in
 * the person menu on a phone. */
async function toggleAmounts(page: Page, name: string): Promise<void> {
  const bar = page.getByRole("button", { name }).first();
  if (await bar.isVisible()) {
    await bar.click();
    return;
  }
  const who = page.getByRole("button", { name: /Signed in as/ }).first();
  // The menu may still be open from the last press.
  if ((await who.getAttribute("aria-expanded")) !== "true") await who.click();
  await page.locator("[role=menuitemcheckbox], [role=menuitem]")
    .filter({ hasText: /(Hide|Show) amounts/ }).first().click();
}

/** What a person reads in the page body, as one string. */
const read = (page: Page): Promise<string> => main(page).innerText();

test("a leave request: sent by the employee, booked by the manager",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, /^Employee/);
    await go(page, "#/time-off");
    await page.getByRole("button", { name: "Request time off" }).click();
    await page.getByLabel("First day", { exact: true }).fill("2026-11-02");
    await page.getByLabel("Last day", { exact: true }).fill("2026-11-06");
    await page.getByLabel("Reason", { exact: true })
      .selectOption({ label: "Travel" });
    await page.getByRole("button", { name: "Send request" }).click();
    await expect(page.getByText("Sent to Arjun Menon")).toBeVisible();
    await expect(main(page)).toContainText(
      "Waiting for Arjun Menon, Operations manager");
    await expect(main(page)).toContainText("2 – 6 November");

    await roleAs(page, /^Team manager/);
    await go(page, "#/time-off");
    await expect(main(page)).toContainText("2 requests need your decision");
    const card = page.getByRole("listitem").filter({ has: page.getByRole(
      "link", { name: "Jose Reyes" }) }).filter({
      hasText: "Waiting for you" }).first();
    await card.getByRole("button", { name: "Book" }).click();
    await expect(main(page)).toContainText("1 request needs your decision");

    // The employee sees the answer, not a request still waiting.
    await roleAs(page, /^Employee/);
    await go(page, "#/time-off");
    const row = page.getByRole("listitem").filter({
      hasText: "2 – 6 November" }).filter({ hasText: "Travel" });
    await expect(row.first()).toContainText(/Booked/);
    await expect(row.first()).not.toContainText("Waiting for Arjun");
  });

test("the GM sees the same month and is told what blocks sign-off",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, /^General manager/);
    await go(page, "#/home");
    const m = main(page);
    await expect(m).toContainText(new RegExp(`AED ${NET}`));
    await expect(m).toContainText(new RegExp(
      `In the salary file\\s*AED ${FILE_HELD}`));
    await expect(m).toContainText(new RegExp(
      `Held out\\s*AED ${HELD.replace(".", "\\.")}`));
    await expect(m).toContainText("Sign off October pay");
    await expect(m).toContainText("Sign-off waits for bank details for " +
      "Priya Nair and Juma Al Zaabi");
    await expect(m).toContainText("Decisions");
  });

test("the IT manager reads no pay anywhere it can go", async ({ page }) => {
  await page.goto("/");
  await roleAs(page, /^IT manager/);
  for (const hash of ["#/home", "#/reports/audit", "#/reports/it-dashboard",
    "#/setup/data/import", "#/people/requests/splits"]) {
    await go(page, hash);
    await page.waitForTimeout(300);
    const text = await read(page);
    for (const n of HEADLINES) expect(text, `${hash} shows ${n}`)
      .not.toContain(n);
    const money = findMoney(text);
    expect(money.map(([rule, hit]) => `${rule} ${hit}`), hash).toEqual([]);
  }
  // The pay run is not the IT manager's: a wall, not a page of figures.
  await go(page, "#/pay-run/review");
  await expect(page.getByRole("heading", { level: 1,
    name: /This page is (for|outside)/ })).toBeVisible();
  for (const n of HEADLINES) expect(await read(page)).not.toContain(n);
});

test("Hide amounts masks the headline figures and shows them again",
  async ({ page }) => {
    await page.goto("/");
    await expect(main(page)).toContainText(new RegExp(`AED ${NET}`));
    await toggleAmounts(page, "Hide amounts");
    for (const hash of ["#/home", "#/pay-run/review", "#/pay-run/pay"]) {
      await go(page, hash);
      await page.waitForTimeout(300);
      const text = await read(page);
      for (const n of HEADLINES) expect(text, `${hash} shows ${n}`)
        .not.toContain(n);
      expect(findMoney(text).map(([r, h]) => `${r} ${h}`), hash).toEqual([]);
      expect(await page.title(), hash).not.toMatch(/\d,\d{3}\.\d{2}/);
    }
    await go(page, "#/home");
    await toggleAmounts(page, "Show amounts");
    await expect(main(page)).toContainText(new RegExp(`AED ${NET}`));
  });

test("Arabic: the page turns right to left and still says the month",
  async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "العربية" }).click();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
    for (const hash of ["#/home", "#/pay-run/review", "#/people",
      "#/reports", "#/time-off"]) {
      await go(page, hash);
      const text = (await read(page)).trim();
      expect(text.length, hash).toBeGreaterThan(40);
      // Arabic words are on the page, not an English page in a flipped
      // frame (the figures and names stay Latin by design).
      expect(text, hash).toMatch(/[؀-ۿ]{3}/);
    }
    await go(page, "#/home");
    await expect(main(page)).toContainText(NET);
    await expect(main(page)).toContainText(FILE_HELD);
    // It survives a reload, and the sign-in does not drop it.
    await page.reload();
    await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
  });

const COMPANIES: [string, string][] = [
  ["najma", "Najma Demo Insurance"],
  ["mirsal", "Mirsal Demo Contracting"],
  ["elnilein", "El Nilein Bank"],
];

for (const [tenant, company] of COMPANIES) {
  test(`tenant ${tenant}: its own company, month and held amount`,
    async ({ page }) => {
      await page.goto(`/?tenant=${tenant}`);
      const m = main(page);
      await expect(m).toContainText(company);
      await expect(m).toContainText("Net pay to 31 people");
      await expect(m).toContainText(/In the salary file\s*AED [\d,]+\.\d{2}/);
      await expect(m).toContainText(/Held out\s*AED [\d,]+\.\d{2}/);
      // The demo bank's name never leaks into another company's page.
      expect(await read(page)).not.toContain("Zarqan");
      await go(page, "#/pay-run/review");
      expect(await read(page)).not.toContain("Zarqan");
      expect(await page.title()).toContain(PRODUCT_NAME.en);
    });
}

test("tenant elnilein keeps the bank's headline figures",
  async ({ page }) => {
    await page.goto("/?tenant=elnilein");
    const m = main(page);
    await expect(m).toContainText(new RegExp(`AED ${NET}`));
    await expect(m).toContainText(new RegExp(
      `In the salary file\\s*AED ${FILE_HELD}`));
    await expect(m).toContainText(new RegExp(
      `Held out\\s*AED ${HELD.replace(".", "\\.")}`));
  });
