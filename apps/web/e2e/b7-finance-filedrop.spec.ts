import { expect, test, type Page } from "@playwright/test";

/**
 * Reports by SFTP, switch on (LEDGER b7), desktop and phone. HR adds a
 * destination on a demo host; the key is typed once and never shown
 * again; a report is scheduled and sent now, and the delivery log shows
 * the line. A host outside .demo.invalid is refused. The employee and
 * the line manager get the no-access page by URL.
 */
const KEY = "b7-typed-key-4471";

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const switchOn = async (page: Page): Promise<void> => {
  await page.goto("/");
  await go(page, "#/fin-switch/filedrop");
  await page.locator('[data-feature="filedrop"]')
    .getByRole("button", { name: "Switch on" }).click();
};

test("HR adds a demo destination, sends a report, and the log shows it",
  async ({ page }) => {
    await switchOn(page);
    await go(page, "#/filedrop/destinations");
    await expect(page.getByRole("heading", { level: 1,
      name: "Reports by SFTP" })).toBeVisible();
    await expect(page.getByText(/Demo connector\. No real server/))
      .toBeVisible();

    await page.getByLabel("Name", { exact: true }).fill("Bank demo");
    await page.getByLabel(/^Host/).fill("sftp.bank.demo.invalid");
    await page.getByLabel("Folder path").fill("/reports/in");
    await page.getByLabel(/^Key/).fill(KEY);
    await page.getByRole("button", { name: "Add destination" }).last()
      .click();
    const row = page.locator("[data-dest]", { hasText: "Bank demo" });
    await expect(row).toContainText("sftp.bank.demo.invalid");
    await expect(row).toContainText("Key stored");

    const text = await page.evaluate(() => document.body.innerText);
    expect(text).not.toContain(KEY);
    await page.reload();
    const again = await page.evaluate(() => document.body.innerText);
    expect(again).not.toContain(KEY);

    await go(page, "#/filedrop/schedules");
    const report = page.getByRole("region", { name: "Payroll bank file" });
    await report.getByLabel(/^Destination/)
      .selectOption({ label: "Bank demo" });
    await report.getByRole("button", { name: "Save schedule" }).click();
    await report.getByRole("button", { name: "Send now" }).click();

    await go(page, "#/filedrop/log");
    const line = page.locator("tr[data-log]").first();
    await expect(line).toContainText("Payroll bank file");
    await expect(line).toContainText("Bank demo");
    await expect(line).toContainText("Delivered");
    await expect(page.getByText("Demo outbox", { exact: true }))
      .toBeVisible();
  });

test("a host outside .demo.invalid and an empty key are refused",
  async ({ page }) => {
    await switchOn(page);
    await go(page, "#/filedrop/destinations");
    await page.getByLabel("Name", { exact: true }).fill("Real bank");
    await page.getByLabel(/^Host/).fill("sftp.bank.example.com");
    await page.getByLabel("Folder path").fill("/reports/in");
    await expect(page.getByText(
      "The host must end in .demo.invalid")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add destination" }).last())
      .toBeDisabled();

    await page.getByLabel(/^Host/).fill("sftp.bank.demo.invalid");
    await expect(page.getByText(
      "The host must end in .demo.invalid")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add destination" }).last())
      .toBeDisabled();
    await expect(page.locator("[data-dest]")).toHaveCount(0);
  });

test("a demo connect failure is logged as failed", async ({ page }) => {
  await switchOn(page);
  await go(page, "#/filedrop/destinations");
  await page.getByLabel("Name", { exact: true }).fill("Bank demo");
  await page.getByLabel(/^Host/).fill("sftp.bank.demo.invalid");
  await page.getByLabel("Folder path").fill("/reports/in");
  await page.getByLabel(/^Key/).fill(KEY);
  await page.getByRole("button", { name: "Add destination" }).last()
    .click();
  await go(page, "#/filedrop/schedules");
  const report = page.getByRole("region", { name: "Payroll bank file" });
  await report.getByLabel(/^Destination/)
    .selectOption({ label: "Bank demo" });
  await report.getByRole("button", { name: "Save schedule" }).click();
  await report.getByLabel(/^Demo outcome/).selectOption({
    label: "Fail at connect" });
  await report.getByRole("button", { name: "Send now" }).click();
  await go(page, "#/filedrop/log");
  await expect(page.locator("tr[data-log]").first())
    .toContainText("Failed: the connection was refused");
});

test("the employee and the line manager get no SFTP pages by URL",
  async ({ page }) => {
    await switchOn(page);
    for (const seat of ["employee", "manager"]) {
      await page.evaluate((w) => localStorage.setItem("signedIn", w), seat);
      await page.reload();
      for (const h of ["#/filedrop/destinations", "#/filedrop/schedules",
        "#/filedrop/log"]) {
        await go(page, h);
        await expect(page.getByRole("heading", { level: 1 }))
          .toContainText("This page is for HR");
        await expect(page.getByRole("heading", { level: 1,
          name: "Reports by SFTP" })).toHaveCount(0);
      }
    }
  });
