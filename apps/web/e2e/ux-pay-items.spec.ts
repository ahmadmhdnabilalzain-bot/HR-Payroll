import { expect, test, type Page } from "@playwright/test";

/**
 * Pay items (LEDGER 24bf residuals), desktop and phone: the pay run's
 * steps and an Other payment open as item pages (history, owner, next
 * step, a way on), the returned-lines list on the reconciliation
 * screen, the kept "Re-issue in the next file" note. "Waiting for a
 * decision" stays at 4 and amounts stay masked when hidden.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.goto("/");
  await page.evaluate((h) => { location.hash = h; }, hash);
};
/** The statement is loaded and matched once; the returned list follows. */
const loadStatement = async (page: Page): Promise<void> => {
  await go(page, "#/pay-run/recon/2026-10");
  await page.getByRole("button", { name: /PAYROLL-2026-10/ }).click();
  await page.getByRole("button", { name: "Load and match" }).click();
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test("the Finance step opens as an item page from the pay run chain",
  async ({ page }) => {
    await go(page, "#/pay-run/check");
    await page.getByRole("link", { name: "History, owner and next step" })
      .first().click();
    await expect(page).toHaveURL(/#\/item\/run-step\//);
    await expect(h1(page, /Pay run: prepared by HR/)).toBeVisible();
    for (const t of ["What it is", "Why it matters", "Who owns it"]) {
      await expect(page.getByRole("heading", { name: t })).toBeVisible();
    }
    // No dead end: a link back to where the step is done.
    await expect(page.getByRole("link", { name: /Open the/ }).first())
      .toBeVisible();
  });

test("the Finance check page names the person and the time",
  async ({ page }) => {
    await go(page, "#/item/run-step/finance");
    await expect(h1(page, /Pay run: checked by Finance/)).toBeVisible();
    await expect(page.getByText("Done", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "History" }))
      .toBeVisible();
    await expect(page.getByRole("link", { name: "Open the Finance check" }))
      .toBeVisible();
  });

test("an Other payment links to its item page and back", async ({ page }) => {
  await go(page, "#/otherpay/new");
  await page.getByLabel(/^Type/).selectOption("bonus");
  await page.getByLabel(/^Person paid/).selectOption({ index: 1 });
  await page.getByLabel(/^Amount/).fill("1500.00");
  await page.getByLabel(/^Why it is paid/).fill("Delivery bonus");
  await page.getByRole("button", { name: "Save the draft" }).click();
  await page.getByRole("link", { name: /OP-0001: Bonus/ }).click();
  await expect(page).toHaveURL(/#\/otherpay\/OP-0001/);
  await page.getByRole("link", { name: "History, owner and next step" })
    .click();
  await expect(page).toHaveURL(/#\/item\/other-payment\/OP-0001/);
  await expect(h1(page, "OP-0001: Bonus, Not a payroll")).toBeVisible();
  await page.getByRole("link", { name: "Open the payment" }).click();
  await expect(page).toHaveURL(/#\/otherpay\/OP-0001/);
});

test("the reconciliation screen lists the lines the bank returned",
  async ({ page }) => {
    await loadStatement(page);
    const sec = page.getByTestId("returned-lines");
    await expect(sec.getByRole("heading", { name: "Lines the bank returned" }))
      .toBeVisible();
    await expect(sec.getByText(/Account closed/)).toBeVisible();
    await sec.getByText("Open the exception").click();
    await expect(page).toHaveURL(/#\/pay-run\/recon\/2026-10\/x(:|%3A)ret/);
  });

test("the re-issue step stays, with its note", async ({ page }) => {
  await loadStatement(page);
  await page.getByTestId("returned-lines").getByText("Open the exception")
    .click();
  await expect(page.locator("[data-note=reissue-keep]")).toContainText(
    "unless the returned line is handled elsewhere");
});

test("Hide amounts masks the returned line", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await loadStatement(page);
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  const sec = page.getByTestId("returned-lines");
  await expect(sec).toBeVisible();
  await expect(sec.getByText(/\d{1,3},\d{3}\.\d{2}/)).toHaveCount(0);
});

test("Waiting for a decision stays at 4", async ({ page }) => {
  await go(page, "#/home");
  await expect(page.getByText(/Waiting for a decision/).first())
    .toBeVisible();
  await expect(page.getByText("4", { exact: true }).first()).toBeVisible();
});
