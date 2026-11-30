import { expect, test, type Page } from "@playwright/test";

/**
 * The settlement document of the exit flow (LEDGER 24cd), walked once:
 * the cancellation step is locked, HR issues the document from the
 * computed settlement, the signed copy is recorded, the step opens;
 * Hide amounts and the IT role see no figure. One worker, one browser:
 *   pnpm e2e:shard resign
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

const EXIT = "#/pay-run/more/exit/emp-014";

/** The story starts with the leaver's document signed (exitdocs/
 * seed.ts). HR takes the signature back and withdraws it, so the walk
 * below starts from nothing issued. Call on the Settlement document tab.
 */
async function clearSeeded(page: Page): Promise<void> {
  const main = page.locator("main");
  await expect(main).toContainText("SD-2026-0001");
  await main.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(main).toContainText("Waiting for the signature");
  await main.getByRole("button", { name: "Withdraw", exact: true }).click();
  await expect(main).toContainText("Not issued yet");
}

test("settlement document: locked, issued, signed, then cancellation opens",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");
    await asRole(page, /^HR/);
    await go(page, EXIT);
    const main = page.locator("main");
    await page.getByRole("tab", { name: "Settlement document" }).click();
    await clearSeeded(page);
    await page.getByRole("tab", { name: "Steps" }).click();

    // The cancellation step is locked until the document is signed.
    const visa = main.locator("li", { hasText: "Residence visa cancelled" });
    await expect(visa).toContainText("Issue the settlement document");
    await expect(visa.getByRole("button", { name: /Mark done/ }))
      .toBeDisabled();

    // The document is made from the computed settlement.
    await page.getByRole("tab", { name: "Settlement document" }).click();
    await expect(main).toContainText("Not issued yet");
    await expect(main).toContainText("191,702.27");
    await expect(main).toContainText("Needs HR decision");
    await expect(main).toContainText("Not computed");
    // The route picker: a closure adds no notice line and says why.
    const route = page.getByRole("combobox", { name: "Route" });
    await route.selectOption("closure");
    await expect(main).toContainText(
      "The law does not say whether notice");
    await route.selectOption("resignation");
    await page.getByRole("button", { name: "Issue the settlement document" })
      .click();
    await expect(main).toContainText("Waiting for the signature");
    await expect(main).toContainText("SD-2026-0002");

    // Still locked while it waits.
    await page.getByRole("tab", { name: "Steps" }).click();
    await expect(visa).toContainText("Waiting for the person's signature");
    await expect(visa.getByRole("button", { name: /Mark done/ }))
      .toBeDisabled();

    // Hide amounts masks the document.
    await page.getByRole("tab", { name: "Settlement document" }).click();
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(main).not.toContainText("191,702");
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();
    await expect(main).toContainText("191,702.27");

    // HR records the signed copy: signed, and the step opens.
    await main.getByText("Record the signed copy").first().click();
    await main.getByRole("button", { name: "Record the signed copy" })
      .click();
    await expect(main.getByRole("status").first()).toContainText(
      "Signed copy recorded by");
    await page.getByRole("tab", { name: "Steps" }).click();
    await expect(visa.getByRole("button", { name: /Mark done/ }))
      .toBeEnabled();
    await visa.getByRole("button", { name: /Mark done/ }).click();
    await expect(visa).toContainText("Done");
  });

test("settlement document: the IT role sees no figure", async ({ page },
info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /^HR/);
  await go(page, EXIT);
  // The story's seeded document is already issued and signed.
  await page.getByRole("tab", { name: "Settlement document" }).click();
  await expect(page.locator("main")).toContainText("SD-2026-0001");
  await asRole(page, /^IT/);
  await go(page, EXIT);
  const body = page.locator("main");
  const tab = page.getByRole("tab", { name: "Settlement document" });
  if (await tab.count() > 0) {
    await tab.click();
    await expect(body).not.toContainText("191,702");
  } else {
    await expect(body).not.toContainText("191,702");
  }
});

test("the cancellation lock holds on the People leavers page too",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^HR/);
    await go(page, EXIT);
    await page.getByRole("tab", { name: "Settlement document" }).click();
    await clearSeeded(page);
    await go(page, "#/people/moves/leavers/emp-014");
    await page.getByRole("tab", { name: "Checklist" }).click();
    const visa = page.locator("main").locator("li",
      { hasText: "Residence visa cancelled" });
    await expect(visa).toContainText("Issue the settlement document");
    await expect(visa.getByRole("button", { name: /Mark done/ }))
      .toBeDisabled();
  });
