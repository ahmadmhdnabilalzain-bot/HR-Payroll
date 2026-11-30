import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const clean = async (page: Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

async function signInAs(page: Page, who: string): Promise<void> {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("e-mail notifications through the demo mailbox", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await signInAs(page, "hr");
  await go(page, "#/notify-email/settings");
  await expect(page.getByRole("heading", { level: 1,
    name: "E-mail notifications" })).toBeVisible();
  await expect(page.getByText(/nothing is sent to a real address/i)
    .first()).toBeVisible();
  await expect(page.getByRole("button", {
    name: "Send a test to the Demo mailbox" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "Send e-mail notifications" })
    .check();
  await expect(page.getByText(/^On\. People who opted in/)).toBeVisible();
  await page.waitForTimeout(1500); // let the toast settle
  await clean(page);

  await signInAs(page, "employee");
  await go(page, "#/notify-email/mine");
  await page.getByRole("checkbox", { name: "Payslip ready" }).check();
  await page.getByRole("button", { name: "Send me a test" }).click();
  await go(page, "#/notify-email/mailbox");
  await expect(page.getByText("A test message from the Demo mailbox"))
    .toBeVisible();
  await clean(page);

  await go(page, "#/notify-email/mine");
  await page.getByRole("combobox", { name: /Language of my/ })
    .selectOption("ar");
  await page.getByRole("button", { name: "Send me a test" }).click();
  await go(page, "#/notify-email/mailbox");
  await expect(page.getByText("رسالة تجريبية من صندوق البريد التجريبي"))
    .toBeVisible();

  await signInAs(page, "hr");
  await go(page, "#/notify-email/settings");
  await page.getByLabel("Address for the test")
    .fill("sam@demo-unreachable.example");
  await page.getByRole("button", { name: "Send a test to the Demo mailbox" })
    .click();
  const row = page.getByRole("row").filter({
    hasText: "sam@demo-unreachable.example" });
  await expect(row).toContainText("Failed");
  await expect(row).toContainText("demo-unreachable");
  await clean(page);
});
