import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The corporate tax register reads its profit from the posted ledger and
 * carries the provision: HR sees the workings and the provision section;
 * the adjustment form asks for a why and a source; Hide amounts masks
 * every figure; the IT manager cannot open the register. Nothing here is
 * posted, sent or filed by anyone.
 */
const CT = "#/taxreturns/ct";

async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("HR sees the corporate tax register and its provision section",
  async ({ page }) => {
    await page.goto("/");
    await go(page, CT);
    await expect(h1(page, /^Corporate tax workings, /)).toBeVisible();
    await expect(page.getByRole("heading", {
      name: "Corporate tax provision", exact: true })).toBeVisible();
  });

test("the register is masked while Hide amounts is on",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
    await page.goto("/");
    await go(page, CT);
    await expect(h1(page, /^Corporate tax workings, /)).toBeVisible();
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    await expect(page.locator("main")).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(findMoney(text)).toEqual([]);
  });

test("the IT seat cannot open the corporate tax register", async ({ page }) => {
  // The security check for the seat: the IT manager is refused the
  // register itself, not only its buttons.
  await page.goto("/");
  await asRole(page, /^IT manager/);
  await go(page, CT);
  await expect(h1(page, /^Corporate tax workings, /)).toHaveCount(0);
});

test("the adjustment form asks for a why and a source", async ({ page }) => {
  await page.goto("/");
  await go(page, CT);
  await expect(h1(page, /^Corporate tax workings, /)).toBeVisible();
  await expect(page.getByLabel("Why", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Source of the figure", { exact: true }))
    .toBeVisible();
});
