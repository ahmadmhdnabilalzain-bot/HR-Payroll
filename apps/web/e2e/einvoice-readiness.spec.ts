import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * E-invoicing readiness, on desktop and on phone: the counts and the
 * plain statement, a date opened in the explain drawer with its source,
 * an unsourced rule left uncomputed, the checks with links to the
 * invoices, the report as a PDF, the generic export with its checksum,
 * a file verified against it (and a changed one refused), the audit
 * trail, and Hide amounts stopping the file.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const STATEMENT = /No accredited service provider is appointed or connected/;

test("readiness: counts, the plain statement, dates with their sources",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/einvoice");
    await expect(heading(page, "E-invoicing readiness")).toBeVisible();
    await expect(page.getByText(STATEMENT).first()).toBeVisible();
    await expect(page.getByText("Invoices checked")).toBeVisible();

    // Five checks, each with passed / total; the tax check has one failure.
    await expect(page.locator("tr[data-check]")).toHaveCount(5);
    await expect(page.locator("tr[data-check=vat]")).toContainText("15 / 16");
    await expect(page.locator("tr[data-check=numbering]"))
      .toContainText("13 / 16");

    // A date opens in the explain drawer with its source and status.
    const live = page.locator("tr[data-rule=largeGoLive]");
    await expect(live).toContainText("1 January 2027");
    await expect(live).toContainText("Official source");
    await live.getByRole("button").click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toContainText(/Ministerial Decision 244/);
    await expect(drawer).toContainText(/does not say whether/);
    await page.keyboard.press("Escape");

    // The rule with no source is not computed.
    const fta = page.locator("tr[data-rule=ftaReportingDeadline]");
    await expect(fta).toContainText("Not computed: no source found");
    await expect(fta).toContainText("No source found");

    // A secondary-sourced rule says so.
    await expect(page.locator("tr[data-rule=issueWindowBusinessDays]"))
      .toContainText("Secondary source");

    // The band is worked out only from an entered revenue.
    const revenue = page.getByLabel(/Revenue of the last accounting period/);
    await expect(page.locator("[data-einv=band]"))
      .toContainText("Not worked out");
    await revenue.fill("60,000,000");
    await expect(page.locator("[data-einv=band]"))
      .toContainText("Large group");
    await expect(page.locator("tr[data-rule=largeGoLive]"))
      .toContainText("Your group");
    await revenue.fill("1,000,000");
    await expect(page.locator("[data-einv=band]"))
      .toContainText("Small group");
  });

test("checks link to each invoice and say what to fix", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/einvoice/checks");
  await expect(heading(page, "Invoice checks")).toBeVisible();
  const row = page.locator("li[data-doc='si-SI-2026-0008']");
  await expect(row).toContainText("not the net times the rate");
  await row.getByRole("link").click();
  await expect(heading(page, "Invoice SI-2026-0008")).toBeVisible();
  await expect(page.getByText(/not the net times the rate/)).toBeVisible();

  // The gap, the duplicate and the TRN shape each point at an invoice.
  await go(page, "#/einvoice/checks");
  await expect(page.locator("li[data-doc='si-SI-2026-0007']"))
    .toContainText("SI-2026-0006");
  await expect(page.locator("li[data-doc='si-SI-2026-0009']"))
    .toContainText("not 15 digits");
  await expect(page.locator("li[data-doc='si-SI-2026-0005']"))
    .toContainText("used on 2 invoices");

  // A supplier bill links to its page in Supplier bills.
  await page.locator("li[data-doc='bill-s6']").getByRole("link").click();
  await expect(page).toHaveURL(/#\/payables\/bills\/bill-s6/);
});

test("the report downloads as a PDF and is written to the audit trail",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/einvoice");
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download report (PDF)" })
      .click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^einvoice-readiness-.*\.pdf$/);
    const head = readFileSync(await file.path()).subarray(0, 5)
      .toString("latin1");
    expect(head).toBe("%PDF-");
    await go(page, "#/einvoice/export");
    await expect(page.getByRole("cell", { name: "PDF report" }))
      .toBeVisible();
  });

test("export: JSON and XML with a checksum, verified, audited",
  async ({ page }, info) => {
    await page.goto("/");
    await go(page, "#/einvoice/export");
    await expect(heading(page, "Invoice export")).toBeVisible();
    await expect(page.getByText(STATEMENT).first()).toBeVisible();
    await expect(page.getByText("Nothing has been exported yet."))
      .toBeVisible();
    const sum = page.locator("[data-einv=checksum]");
    await expect(sum).toHaveText(/^[0-9a-f]{64}$/);
    const shown = (await sum.textContent()) ?? "";

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download JSON" }).click();
    const json = await download;
    expect(json.suggestedFilename()).toMatch(/\.json$/);
    const saved = await json.path();
    const body = readFileSync(saved, "utf8");
    const doc = JSON.parse(body) as { schema: string; notice: string;
      invoices: unknown[] };
    expect(doc.schema).toBe("mubinflow.invoice-export");
    expect(doc.notice).toMatch(/Not an authority format/);
    expect(doc.invoices.length).toBe(16);
    await expect(page.getByText(/Exported .*audit trail/).first())
      .toBeVisible();

    const xml = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download XML" }).click();
    const x = await xml;
    expect(x.suggestedFilename()).toMatch(/\.xml$/);
    expect(readFileSync(await x.path(), "utf8"))
      .toContain('xmlns="urn:mubinflow:invoice-export:1"');
    await expect(page.locator("table tbody tr").filter({
      hasText: /JSON file|XML file/ })).toHaveCount(2);
    await expect(page.locator("table tbody").last()).toContainText(shown);

    // The downloaded file matches the checksum shown; a changed one not.
    const input = page.getByLabel("File to verify");
    await input.setInputFiles(saved);
    await page.getByRole("button", { name: "Use the checksum above" })
      .click();
    await page.getByRole("button", { name: "Verify the file",
      exact: true }).click();
    await expect(page.locator("[data-einv=verify]"))
      .toContainText("The file matches the checksum.");
    const changed = info.outputPath("changed.json");
    writeFileSync(changed, `${body} `);
    await input.setInputFiles(changed);
    await page.getByRole("button", { name: "Verify the file",
      exact: true }).click();
    await expect(page.locator("[data-einv=verify]"))
      .toContainText("does not match");

    // The audit trail has the exports and the checks, and no amount.
    await go(page, "#/reports/audit");
    await expect(page.getByText(/made a JSON file of 16 checked invoices/)
      .first()).toBeVisible();
    await expect(page.getByText(/nothing was sent to any authority/i)
      .first()).toBeVisible();
    await expect(page.getByText(/checked the file .* it does not match/)
      .first()).toBeVisible();
  });

test("Hide amounts stops the file and masks every figure",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
    await page.goto("/");
    await go(page, "#/einvoice/export");
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    await expect(page.getByText(/Amounts are hidden, so a file/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Download JSON" }))
      .toBeDisabled();
    await expect(page.getByRole("button", { name: "Download XML" }))
      .toBeDisabled();
    for (const hash of ["#/einvoice", "#/einvoice/checks",
      "#/einvoice/invoice/si-SI-2026-0008", "#/einvoice/export"]) {
      await go(page, hash);
      await expect(page.locator("main")).toBeVisible();
      const text = await page.evaluate(() => document.body.innerText);
      expect(findMoney(text)).toEqual([]);
    }
  });
