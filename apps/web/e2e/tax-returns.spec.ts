import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Tax returns (VAT and corporate tax), prepared for filing: HR settles
 * the input tax claims and the portal boxes, sends the VAT return for
 * review; HR cannot review it; the Finance officer reviews; the General
 * manager signs off; the PDF is prepared and audited; the corporate tax
 * workings open; Hide amounts masks every figure; the IT manager is
 * outside. Nothing here is filed, sent or accepted by anyone.
 */
const VAT = "#/taxreturns/vat";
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

test("VAT: settle, send, review, sign off, then the PDF", async ({ page }) => {
  await page.goto("/");
  await go(page, VAT);
  await expect(h1(page, /^VAT return, /)).toBeVisible();
  await expect(page.getByText(/Prepared for filing: nothing here is sent/))
    .toBeVisible();
  await expect(page.getByText("Being prepared").first()).toBeVisible();

  // Nothing can be sent while a problem is open.
  await expect(page.getByRole("heading", { name: /To settle before/ }))
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Send for review" }))
    .toHaveCount(0);

  // Every claim is a person's decision.
  const claim = page.getByRole("button", { name: "Claim in full" });
  const bills = await claim.count();
  expect(bills).toBeGreaterThan(0);
  for (let i = 0; i < bills; i++) {
    await claim.nth(i).click();
    await expect(claim.nth(i)).toHaveAttribute("aria-pressed", "true");
  }
  // Boxes 2, 6 and 7 are typed from the portal, never worked out.
  const none = page.getByRole("button", { name: "Nothing this period" });
  await expect(none).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await none.nth(i).click();
    await expect(none.nth(i)).toHaveAttribute("aria-pressed", "true");
  }
  for (const b of [2, 6, 7]) {
    await expect(page.locator("main")).toContainText(`Box ${b}, `);
  }

  // A figure opens its working with the rule's source and status.
  await page.locator("tr[data-box]").first().getByRole("button").first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // HR sends it; HR cannot also review it.
  await page.getByRole("button", { name: "Send for review" }).click();
  await expect(page.getByText("Waiting for review").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Review and send on" }))
    .toHaveCount(0);
  await expect(page.locator("[data-why=same-person]")).toBeVisible();
  // The claims are locked once it is sent.
  await expect(claim).toHaveCount(0);

  // The Finance officer reviews; the General manager signs off.
  await asRole(page, /Finance officer/);
  await go(page, VAT);
  await page.getByRole("button", { name: "Review and send on" }).click();
  await expect(page.getByText("Waiting for the General manager").first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Sign off for filing" }))
    .toHaveCount(0);
  await asRole(page, /^General manager/);
  await go(page, VAT);
  await page.getByRole("button", { name: "Sign off for filing" }).click();
  await expect(page.getByText("Signed off, prepared for filing").first())
    .toBeVisible();
  await expect(page.locator("main")).not.toContainText(
    /accepted by|filed with|approved/i);

  // The PDF is prepared on the letterhead.
  await expect(page.getByRole("button", {
    name: /Download the prepared return/ })).toBeVisible();
});

test("VAT: declining sends it back with a reason", async ({ page }) => {
  await page.goto("/");
  await go(page, VAT);
  const claim = page.getByRole("button", { name: "Claim in full" });
  for (let i = 0; i < await claim.count(); i++) await claim.nth(i).click();
  const none = page.getByRole("button", { name: "Nothing this period" });
  for (let i = 0; i < 3; i++) await none.nth(i).click();
  await page.getByRole("button", { name: "Send for review" }).click();
  await asRole(page, /Finance officer/);
  await go(page, VAT);
  const why = page.getByLabel(/Why it goes back/);
  await why.fill("Box 6 needs the import papers");
  await page.getByRole("button", { name: "Decline and send back" }).click();
  await expect(page.getByText(/Declined by .*Box 6 needs the import/))
    .toBeVisible();
  await expect(page.getByText("Being prepared").first()).toBeVisible();
});

test("corporate tax: the workings open, with the period still open",
  async ({ page }) => {
    await page.goto("/");
    await go(page, CT);
    await expect(h1(page, /^Corporate tax workings, /)).toBeVisible();
    await expect(page.getByText(/The year is still open/)).toBeVisible();
    await expect(page.getByText(/Prepared for filing only/)).toBeVisible();
    await expect(page.locator("main")).not.toContainText(
      /accepted by|filed with|approved/i);
    await page.getByRole("navigation", { name: "Tax returns" })
      .getByRole("link", { name: "VAT return" }).click();
    await expect(h1(page, /^VAT return, /)).toBeVisible();
  });

test("Hide amounts masks every figure", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await page.goto("/");
  await go(page, VAT);
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
  for (const hash of [VAT, CT]) {
    await go(page, hash);
    await expect(page.locator("main")).toBeVisible();
    const text = await page.evaluate(() => document.body.innerText);
    expect(findMoney(text)).toEqual([]);
  }
});

test("the IT manager is outside", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /^IT manager/);
  await go(page, VAT);
  await expect(h1(page, /^VAT return, /)).toHaveCount(0);
  await go(page, CT);
  await expect(h1(page, /^Corporate tax workings, /)).toHaveCount(0);
});
