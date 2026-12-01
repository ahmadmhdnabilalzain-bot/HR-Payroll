import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const clean = async (page: Page) => {
  // Let the page finish its fade-in: a contrast check mid-fade
  // reads the faded text (same settle as notify-email.spec.ts).
  await page.waitForTimeout(1200);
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

const MINE = "#/notify-email/mine";
const MAILBOX = "#/notify-email/mailbox";

/** HR switches e-mail notifications on for the company. */
async function companyOn(page: Page): Promise<void> {
  await page.goto("/");
  await signInAs(page, "hr");
  await go(page, "#/notify-email/settings");
  await page.getByRole("checkbox", { name: "Send e-mail notifications" })
    .check();
  await expect(page.getByText(/^On\. People who opted in/)).toBeVisible();
}

test("required notices: the employee's e-mail box stays on", async ({
  page }) => {
  test.setTimeout(120000);
  await companyOn(page);
  await signInAs(page, "employee");
  await go(page, MINE);
  const matrix = page.getByRole("region", {
    name: "Notices and where they reach you" });
  await expect(matrix.getByText(
    "Required notice: you cannot switch this kind off.")).toHaveCount(2);
  for (const kind of ["Decision waiting", "Paper expiring"]) {
    const box = page.getByRole("checkbox", { name: `${kind}: E-mail` });
    await expect(box).toBeChecked();
    await expect(box).toBeDisabled();
  }
  await expect(page.getByRole("checkbox", { name: "Payslip ready: E-mail" }))
    .toBeEnabled();
  await clean(page);
});

test("a notice can be unsubscribed from the mailbox footer", async ({
  page }) => {
  test.setTimeout(120000);
  await companyOn(page);
  await signInAs(page, "employee");
  await go(page, MINE);
  await page.getByRole("checkbox", { name: "Payslip ready: E-mail" })
    .check();
  await page.getByRole("button", { name: "Send me a test" }).click();
  await go(page, MAILBOX);
  await expect(page.getByText("A test message from the Demo mailbox"))
    .toBeVisible();
  await page.getByRole("button", {
    name: "Unsubscribe from this kind by e-mail" }).click();
  await expect(page.getByText(
    /Unsubscribed\. You will not get this kind by e-mail\./)).toBeVisible();
  await clean(page);
});

test("the daily digest option is offered on my notifications", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "employee");
  await go(page, MINE);
  const digest = page.getByLabel("Digest");
  await expect(digest.locator("option")).toHaveText(["Immediate",
    "Daily digest"]);
  await digest.selectOption("daily");
  await expect(page.getByText(/A daily digest puts your held notices/))
    .toBeVisible();
  await clean(page);
});
