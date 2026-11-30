import { expect, test, type Page } from "@playwright/test";

/**
 * The leaver's settlement document is on record when the story starts
 * (exitdocs/seed.ts): HR opens it from Final settlements and reads its
 * lines, the total (the settlement's 191,702.27), the signature and the
 * PDF. Hide amounts masks the lines; the leaver finds the same document
 * on their own page. One worker, one browser:
 *   npx playwright test e2e/demo-settlement.spec.ts --workers=1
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

const LIST = "#/pay-run/settlements";
const LEAVER = "emp-014";
const NAME = "James Whitfield";

test("HR opens the seeded settlement document with its lines",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(180000);
    await page.goto("/");
    await asRole(page, /^HR/);
    await go(page, LIST);
    const main = page.locator("main");

    // The list row opens the leaver's record (no dead link).
    await main.getByRole("link", { name: new RegExp(NAME) }).first()
      .click();
    await expect(page).toHaveURL(new RegExp(`settlements/${LEAVER}`));
    await expect(page.getByRole("heading", { level: 1, name: NAME }))
      .toBeVisible();

    await page.getByRole("tab", { name: "Settlement document" }).click();
    const panel = page.getByRole("tabpanel");
    const lines = panel.getByRole("list",
      { name: "What the document states" });
    await expect(lines).toBeVisible();
    // Not a blank page: the lines, the total, the status, the reference.
    await expect(lines.locator("[data-line=gratuity]")).toContainText(
      "End-of-service gratuity");
    await expect(lines.locator("[data-line=leave]")).toContainText(
      "Unused annual leave");
    await expect(lines).toContainText("Total of the lines worked out");
    await expect(lines).toContainText("191,702.27");
    await expect(panel).toContainText("Signed");
    await expect(panel).toContainText("SD-2026-0001");
    await expect(panel).toContainText(`Signed by ${NAME}`);
    // Nothing left to issue: it is on record.
    await expect(panel.getByRole("button",
      { name: "Issue the settlement document" })).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Download PDF" }))
      .toBeVisible();

    // Hide amounts masks the document's lines and total.
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(lines).not.toContainText("191,702");
    await expect(lines.locator("[data-line=gratuity]")).not.toContainText(
      /\d,\d{3}\.\d{2}/);
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();
    await expect(lines).toContainText("191,702.27");

    // The PDF downloads, named without an amount.
    const [file] = await Promise.all([page.waitForEvent("download"),
      panel.getByRole("button", { name: "Download PDF" }).click()]);
    expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    expect(file.suggestedFilename()).not.toMatch(/191/);
  });

test("the leaver's own page shows the same signed document",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(120000);
    await page.goto("/");
    await page.evaluate((w) => localStorage.setItem("signedIn", w), LEAVER);
    await page.reload();
    await go(page, "#/exitdoc");
    const main = page.locator("main");
    await expect(main).toContainText("Your settlement document");
    await expect(main).toContainText("191,702.27");
    await expect(main).toContainText(`Signed by ${NAME}`);
    // Signed already: nothing to sign.
    await expect(main.getByRole("button", { name: "Sign", exact: true }))
      .toHaveCount(0);
    await expect(main.getByRole("button", { name: "Download PDF" }))
      .toBeVisible();
  });
