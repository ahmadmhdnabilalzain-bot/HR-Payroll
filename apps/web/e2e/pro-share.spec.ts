import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Share with PRO: HR shares an expiring paper, the PRO opens the link,
 * comments and attaches a quotation, HR signs it off. State lives in
 * memory, so the two sides are reached with the buttons, never by
 * reloading.
 */
const clean = async (page: Page) => {
  await page.waitForTimeout(600); // a tab or a sheet may still be fading in
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => `${v.id} ${v.nodes.map((n) =>
    n.html.slice(0, 80)).join(" | ")}`)).toEqual([]);
};
const fits = async (page: Page) => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth -
    document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

test("hr-shares-pro-quotes-hr-signs-off", async ({ page }) => {
  await page.goto("/#/people/papers/expiring");
  await expect(page.getByRole("heading", { level: 1,
    name: "Documents expiring" })).toBeVisible();
  await page.getByRole("button", { name: "Share with PRO" }).first()
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("Required documents")).toBeVisible();
  await expect(sheet.getByText("Missing").first()).toBeVisible();
  await expect(sheet.getByLabel("Email preview"))
    .toContainText("#/pro/c1-");
  await expect(sheet.getByText("To:")).toBeVisible();
  await expect(sheet.getByText("Demo: no email leaves this browser"))
    .toBeVisible();
  await expect(sheet.getByText("Reminders, automatic")).toBeVisible();
  await sheet.getByLabel("Note from HR").fill("Please start today.");
  await clean(page);
  await sheet.getByRole("button", { name: "Send to PRO" }).click();
  await expect(sheet.getByText(/^Shared with /)).toBeVisible();
  await sheet.getByRole("link", { name: "Open as the PRO (demo)" }).click();

  // The PRO's page: slim, no company menu, the link is the access.
  await expect(page.getByText("This link opens only this case."))
    .toBeVisible();
  await expect(page.getByRole("button", { name: /Signed in as/ }))
    .toHaveCount(0);
  await expect(page.getByText("Please start today.", { exact: true }))
    .toBeVisible();
  await clean(page);
  await fits(page);
  await page.getByLabel("Add a comment").fill("Started the application.");
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Started the application.")).toBeVisible();
  await page.getByLabel("I need").selectOption("authorisation-letter");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Waiting", { exact: true })).toBeVisible();
  await page.getByLabel(/^Government fees/).fill("450.00");
  await page.getByLabel(/^Service fee/).fill("200");
  await page.getByLabel("What the fees cover").fill("Renewal and typing");
  await page.getByLabel("Days the work will take").fill("10");
  await page.getByRole("button", { name: "Use a sample file" }).click();
  await page.getByRole("button", { name: "Send to the bank" }).click();
  await expect(page.getByText("Waiting for the bank")).toBeVisible();
  await expect(page.getByText(/AED 650\.00/).first()).toBeVisible();

  // Back at the bank: the bell, the case, the sign-off.
  await page.getByRole("link", { name: "Back to the bank (demo)" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "renewal");
  await expect(page.getByText("Review the quotation")).toBeVisible();
  await page.getByRole("tab", { name: /^Requests/ }).click();
  await expect(page.getByLabel(/^Reply \(drafted for you\)/))
    .not.toHaveValue("");
  await page.getByRole("button", { name: "Send letter" }).click();
  await page.getByRole("tab", { name: /^Quotation/ }).click();
  await expect(page.getByText("AED 650.00").first()).toBeVisible();
  await page.getByRole("button", { name: "Sign off quotation" }).click();
  await page.getByRole("tab", { name: "Case" }).click();
  await expect(page.getByText("Ready to pay.")).toBeVisible();
  await expect(page.getByText("Quotation, ")).toHaveCount(0);
  await clean(page);
  await fits(page);

  // The PRO carries on. Closing waits for Finance, payment and the
  // invoice (see pro-transaction.spec.ts).
  await page.getByRole("link", { name: "Open as the PRO (demo)" }).click();
  await page.getByRole("button", { name: "Mark In progress" }).click();
  await page.getByRole("button", { name: "Mark Documents returned" })
    .click();
  await page.getByRole("link", { name: "Back to the bank (demo)" }).click();
  await expect(page.getByRole("button", { name: "Close case" }))
    .toBeDisabled();
});

test("the row says who has it, and the list opens the case",
  async ({ page }) => {
    await page.goto("/#/people/papers/expiring");
    await page.getByRole("button", { name: "Share with PRO" }).first()
      .click();
    await page.getByRole("button", { name: "Send to PRO" }).click();
    await page.getByRole("dialog").getByText("Close", { exact: true })
      .click();
    await expect(page.getByText(/With PRO: Gulf Gate Document Services, /)
      .first()).toBeVisible();
    await page.goto("/#/people/papers/pro");
    await expect(page.getByRole("heading", { level: 1,
      name: "PRO cases" })).toBeVisible();
    await clean(page);
  });

test("no pro means the button is off, with the reason",
  async ({ page }) => {
    await page.goto("/#/setup/pro");
    await page.getByLabel("Firm").selectOption("none");
    await page.getByRole("button", { name: "Save" }).click();
    await page.goto("/#/people/papers/expiring");
    await expect(page.getByRole("button", { name: "Share with PRO" })
      .first()).toBeDisabled();
    await expect(page.getByText("No PRO is assigned. Set one in Setup.")
      .first()).toBeVisible();
  });

test("the share can be undone from the sheet", async ({ page }) => {
  await page.goto("/#/people/papers/expiring");
  await page.getByRole("button", { name: "Share with PRO" }).first()
    .click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("button", { name: "Send to PRO" }).click();
  await sheet.getByRole("button", { name: "Undo the share" }).click();
  await expect(sheet.getByRole("button", { name: "Send to PRO" }))
    .toBeVisible();
  await page.goto("/#/people/papers/pro");
  await expect(page.getByText("PRO-2026-0001")).toHaveCount(0);
  await expect(page.getByText("PRO-2026-0101").first()).toBeVisible();
});

test.describe("the link without a sign-in", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("opens the slim page, not the sign-in or the company menu",
    async ({ page }) => {
      await page.goto("/#/pro/not-a-case");
      await expect(page.getByText("This link is not open here"))
        .toBeVisible();
      await expect(page.getByRole("link",
        { name: "Back to the bank (demo)" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Search/ }))
        .toHaveCount(0);
      // Only the head's own location trail, never the company menu.
      await expect(page.getByRole("navigation").and(page.locator(
        ":not([aria-label=Location])"))).toHaveCount(0);
      await expect(page.getByText(/Sign in/i)).toHaveCount(0);
    });
});

test("an unknown link says so", async ({ page }) => {
  await page.goto("/#/pro/not-a-case");
  await expect(page.getByText("This link is not open here")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to the bank (demo)" }))
    .toBeVisible();
});
