import { crc32 } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";

/** Document intelligence: attach, read, check, draft, sign off. */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const waiting = async (page: Page): Promise<void> => {
  await go(page, "#/reports/dashboard-hr");
  await expect(page.locator("main tbody tr", { hasText:
    "Waiting for a decision" })).toContainText("4");
};
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0, 0, 0, 0]);

function zipOf(files: Record<string, Buffer>): Buffer {
  const parts: Buffer[] = [];
  const cd: Buffer[] = [];
  let at = 0;
  for (const [name, data] of Object.entries(files)) {
    const nm = Buffer.from(name);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt32LE(crc32(data), 14);
    h.writeUInt32LE(data.length, 18);
    h.writeUInt32LE(data.length, 22);
    h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0);
    c.writeUInt32LE(crc32(data), 16);
    c.writeUInt32LE(data.length, 20);
    c.writeUInt32LE(data.length, 24);
    c.writeUInt16LE(nm.length, 28);
    c.writeUInt32LE(at, 42);
    parts.push(h, nm, data);
    cd.push(c, nm);
    at += 30 + nm.length + data.length;
  }
  const dir = Buffer.concat(cd);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}

test("a supplier invoice: read, check, draft, signed off by another",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await waiting(page);
    await go(page, "#/docread");
    await expect(page.getByRole("heading", { level: 1,
      name: "Documents read" })).toBeVisible();
    await page.getByLabel("Document is for").selectOption("payable");
    await expect(page.getByText(/Demo reader: reads the sample documents/)
      .first()).toBeVisible();
    await page.getByLabel("Try a sample").selectOption("garage");
    await expect(page.getByText("Al Noor Auto Garage LLC").first())
      .toBeVisible();
    await expect(page.getByLabel("Invoice number")).toHaveValue("AN-77214");
    await expect(page.getByLabel("Total", { exact: true })).toHaveValue("1,443.75");
    await expect(page.getByText("Read as an invoice")).toBeVisible();
    await expect(page.getByText("Supplier details to verify")).toBeVisible();
    // One tap to correct; the corrected field is marked so.
    await page.getByLabel("Address").fill("Industrial Area 5, Mussafah");
    await expect(page.getByText("Corrected by you")).toBeVisible();
    await page.getByRole("button", { name: "Prepare draft" }).click();
    await expect(page.getByRole("heading", { name: /^Drafts \(1\)/ }))
      .toBeVisible();
    await expect(page.getByText("Waiting for someone else to sign off."))
      .toBeVisible();
    await waiting(page);

    await asRole(page, /General manager/);
    await go(page, "#/docread");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Signed off", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByText(/Booking comes with the finance ledger/))
      .toBeVisible();
  });

test("a picture says it could not be read; no values are invented",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/docread");
    await page.getByLabel("Document is for").selectOption("payable");
    await page.locator("input[type=file]").first().setInputFiles({
      name: "scan.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByText(/I could not read this file: enter the details/)
      .first()).toBeVisible();
    await expect(page.getByLabel("Supplier")).toHaveValue("");
    await expect(page.getByLabel("Total", { exact: true })).toHaveValue("");
    await expect(page.getByText("Not found. Enter it.").first())
      .toBeVisible();
  });

test("the same invoice twice is a duplicate and needs a reason",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/docread");
    await page.getByLabel("Document is for").selectOption("payable");
    await page.getByLabel("Try a sample").selectOption("wrong-total");
    await expect(page.getByText(/Subtotal plus VAT is/)).toBeVisible();
    await go(page, "#/docread");
    await page.getByLabel("Try a sample").selectOption("wrong-total");
    await expect(page.getByText("Duplicate.")).toBeVisible();
    await page.getByRole("button", { name: "Prepare draft" }).click();
    await expect(page.getByText(/looks like a duplicate/)).toBeVisible();
    await page.getByLabel("Reason to go on anyway").fill("Re-issued copy");
    await page.getByRole("button", { name: "Prepare draft" }).click();
    await expect(page.getByRole("heading", { name: /^Drafts \(1\)/ }))
      .toBeVisible();
  });

test("a zip of documents opens as one list", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "no file chooser on a phone");
  await page.goto("/#/docread");
  await page.getByLabel("Document is for").selectOption("payable");
  const zip = zipOf({ "a.png": PNG, "../evil.pdf": Buffer.from("x"),
    "b.png": PNG });
  await page.locator("input[type=file]").first().setInputFiles({
    name: "bundle.zip", mimeType: "application/zip", buffer: zip });
  await expect(page.getByRole("heading", { name: /^To check \(2\)/ }))
    .toBeVisible();
  await expect(page.getByText(/Skipped:.*evil.pdf/)).toHaveCount(0);
});

test("the IT role sees no amounts on an invoice", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /IT manager/);
  await go(page, "#/docread");
  await page.getByLabel("Try a sample").selectOption("it-monitors");
  await expect(page.getByLabel("Invoice number")).toHaveValue("GP-2026-0412");
  await expect(page.getByLabel("Total", { exact: true })).toHaveValue("AED ••••••");
  await expect(page.getByLabel("Total", { exact: true })).toBeDisabled();
  await expect(page.locator("main")).not.toContainText("5,239.50");
  await expect(page.locator("main")).not.toContainText("4,990.00");
});

test("a visa copy goes to HR only and proposes the new end date",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/docread");
    await page.getByLabel("Document is for").selectOption("employee-doc");
    await page.getByLabel("Try a sample").selectOption("visa-copy");
    await expect(page.getByText("Read as an identity document"))
      .toBeVisible();
    await page.getByRole("button", { name: "Prepare draft" }).click();
    await expect(page.getByText(/Proposes a new end date/)).toBeVisible();
    await asRole(page, /Employee/);
    await go(page, "#/docread");
    await expect(page.getByText(/Proposes a new end date/)).toHaveCount(0);
  });
