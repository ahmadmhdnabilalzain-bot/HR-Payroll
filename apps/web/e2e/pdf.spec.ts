import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/** A real PDF file reaches the viewer: header bytes, a sane size. */
async function pdfFrom(page: Page): Promise<Buffer> {
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).first().click();
  const file = await wait;
  expect(file.suggestedFilename()).toMatch(/\.pdf$/);
  const path = await file.path();
  return readFileSync(path);
}

test("report-downloads-as-a-pdf-file", async ({ page }) => {
  await page.goto("/#/reports/summary");
  const bytes = await pdfFrom(page);
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(3000);
  const text = bytes.toString("latin1");
  expect(text).toContain("AED 933,730.94");
  expect(text).toContain("Zarqan Demo Bank");
});

test("payslip-downloads-as-a-pdf-file", async ({ page }) => {
  await page.goto("/#/people/emp-001/payslip");
  const bytes = await pdfFrom(page);
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(3000);
  expect(bytes.toString("latin1")).toContain("Payslip");
});
