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

/**
 * HR turns the feature on at Setup > Feature switches (off by default).
 * The row's button reads "<title>: Off" until it is switched on.
 */
async function switchOn(page: Page, id: string, title: string,
): Promise<void> {
  await page.evaluate(() => { location.hash = "#/feature-switches"; });
  const row = page.locator(`[data-feature="${id}"]`);
  await expect(row).toBeVisible();
  const off = row.getByRole("button", { name: `${title}: Off` });
  if (await off.count()) await off.click();
  await expect(row.getByRole("button", { name: `${title}: On` }))
    .toBeVisible();
}

const NEW = "#/setup/connections/hooks/new";

/** Open the add-endpoint page (no link to it: the route is typed). */
async function openAdd(page: Page): Promise<void> {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "webhooks", "Webhooks");
  await page.evaluate((h) => { location.hash = h; }, NEW);
  await expect(page.getByRole("heading", { name: "Add an endpoint" }))
    .toBeVisible();
}

test("add an endpoint: the secret shows once, then only masked", async ({
  page }) => {
  test.setTimeout(120000);
  await openAdd(page);
  await page.getByLabel("Address", { exact: true })
    .fill("https://hooks.example.com/payroll");
  await page.getByRole("checkbox", { name: "New starter added" }).check();
  await page.getByRole("checkbox", { name: "Pay run signed off" }).check();
  await page.getByRole("main").getByRole("button", {
    name: "Add endpoint", exact: true }).click();
  await expect(page.getByText(/This secret is shown once/)).toBeVisible();
  const secret = (await page.getByText(/^whsec_demo_/).textContent()) ?? "";
  // Random per endpoint: 32 CSPRNG bytes, hex encoded (sec-5, hookSign.ts).
  expect(secret).toMatch(/^whsec_demo_[0-9a-f]{64}$/);
  await page.getByRole("checkbox", { name: "I have saved this secret" })
    .check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page).toHaveURL(/#\/setup\/connections\/hooks\/hook-n\d+/);
  await page.getByRole("tab", { name: "Settings" }).click();
  await expect(page.getByText(`whsec_…${secret.slice(-4)}`, {
    exact: true })).toBeVisible();
  await expect(page.getByText(secret, { exact: true })).toHaveCount(0);
  await clean(page);
});

test("a non-https address is refused with the demo message", async ({
  page }) => {
  await openAdd(page);
  await page.getByLabel("Address", { exact: true })
    .fill("http://hooks.example.com/payroll");
  await page.getByRole("checkbox", { name: "New starter added" }).check();
  await page.getByRole("main").getByRole("button", {
    name: "Add endpoint", exact: true }).click();
  await expect(page.getByText("Use an address that starts with https://.",
    { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Signing secret" }))
    .toHaveCount(0);
  await clean(page);
});

test("the add page states the endpoint limit of 10", async ({ page }) => {
  await openAdd(page);
  await expect(page.getByText(/A company can have 10 endpoints\./))
    .toBeVisible();
  await clean(page);
});

test("replay on a delivery shows the replay confirmation", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "webhooks", "Webhooks");
  await go(page, "#/setup/connections/hooks/hook-002");
  await page.getByRole("button", { name: "Replay this delivery" })
    .first().click();
  await expect(page.getByText(
    "Replay queued. Nothing is sent outside your browser.",
    { exact: true })).toBeVisible();
  await expect(page.getByText(/Replayed /).first()).toBeVisible();
  await clean(page);
});

test("the event types page lists the six server types and ping", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "webhooks", "Webhooks");
  await page.evaluate((h) => { location.hash = h; },
    "#/setup/connections/events");
  const list = page.getByRole("list", { name: "Webhook event types" });
  await expect(list).toBeVisible();
  await expect(list.getByRole("listitem")).toHaveCount(7);
  for (const name of ["New starter added", "Employee details changed",
    "Leave requested", "Leave signed off", "Pay run signed off",
    "Expense claim decided", "Test event (ping)"]) {
    await expect(list.getByText(name, { exact: true })).toBeVisible();
  }
  await clean(page);
});

test("the employee seat cannot open the add-endpoint page by URL", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "webhooks", "Webhooks");
  await signInAs(page, "employee");
  await page.evaluate((h) => { location.hash = h; }, NEW);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add an endpoint" }))
    .toHaveCount(0);
  await expect(page.getByRole("main").getByRole("button", {
    name: "Add endpoint", exact: true })).toHaveCount(0);
  await clean(page);
});
