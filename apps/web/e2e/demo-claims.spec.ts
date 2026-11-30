import { expect, test, type Page } from "@playwright/test";

/**
 * The seeded expense claims on their way to the ledger: on Setup,
 * Expense accounts, HR sees one claim posted before the demo, one
 * signed off and waiting to be booked, and one declined, each on its own
 * account; the posted claim's journal opens from the card and from the
 * Journals page; Hide amounts masks the card; booking the waiting claim
 * posts its journal. No page is blank.
 */
async function hideAmounts(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
    .first().click();
}

const card = (page: Page) =>
  page.getByRole("region", { name: "Claims to the ledger" });
const row = (page: Page, ref: string) =>
  card(page).getByRole("row").filter({ hasText: ref });

test("claims to the ledger: posted, waiting, declined, three accounts",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "desktop walk");
    await page.goto("/#/ledger/expense-map");
    await expect(page.getByRole("heading", { level: 1,
      name: "Expense accounts" })).toBeVisible();
    await expect(card(page)).toBeVisible();
    await expect(card(page).getByText(/3 categories on 3 accounts/))
      .toBeVisible();
    await expect(row(page, "CLM-S1")).toContainText(
      "6510 Entertainment (non-staff)");
    await expect(row(page, "CLM-S1")).toContainText(
      "Posted and repaid before the demo");
    await expect(row(page, "CLM-S2")).toContainText(
      "6630 Local transport and taxis");
    await expect(row(page, "CLM-S2")).toContainText(
      "Signed off, waiting to be booked");
    await expect(row(page, "CLM-S3")).toContainText("6670 Office supplies");
    await expect(row(page, "CLM-S3")).toContainText("Declined:");
    await expect(card(page)).toContainText("486.00");

    // Hide amounts masks every amount on the card.
    await hideAmounts(page);
    await expect(card(page)).not.toContainText("486.00");
    await expect(card(page)).not.toContainText("185.00");
    await hideAmounts(page);
    await expect(card(page)).toContainText("486.00");

    // The posted claim's journal opens, and it is balanced history.
    await row(page, "CLM-S1").getByRole("link",
      { name: "Open the journal" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /EXB-0001/ })).toBeVisible();
    await expect(page.getByText("Posted before the demo, not in its " +
      "totals")).toBeVisible();
    await expect(page.getByText(/6510 Entertainment/).first())
      .toBeVisible();

    // The Journals page lists it apart; the demo's own list is as it was.
    await page.goto("/#/ledger/journals");
    const before = page.getByRole("region",
      { name: "Posted before the demo" });
    await expect(before.getByRole("link", { name: "EXB-0001" }))
      .toBeVisible();
    await expect(before.getByRole("link", { name: "EPB-0001" }))
      .toBeVisible();
    await expect(page.getByRole("region", { name: "Demo opening journals" }))
      .toBeVisible();
    await before.getByRole("link", { name: "EPB-0001" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /EPB-0001/ })).toBeVisible();

    // Booking the waiting claim posts its journal, once.
    await page.goto("/#/ledger/expense-map");
    await row(page, "CLM-S2").getByRole("button",
      { name: "Book to the ledger: CLM-S2" }).click();
    await expect(row(page, "CLM-S2")).toContainText("Posted to the ledger");
    await row(page, "CLM-S2").getByRole("link",
      { name: "Open the journal" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /EX-0001/ })).toBeVisible();
    await expect(page.locator("main")).not.toBeEmpty();
  });
