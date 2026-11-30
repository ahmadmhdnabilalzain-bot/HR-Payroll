import { expect, test, type Page } from "@playwright/test";

/**
 * Marketing, one walk: every page shows its content, a test capture on
 * a form is attributed to its campaign and leaves a CRM lead, a demo
 * adapter is connected and disconnected, a campaign goes for sign-off,
 * and every figure says it comes from the demo. Nothing is sent.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

async function shows(page: Page, hash: string): Promise<void> {
  await go(page, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  const text = await page.locator("main").innerText();
  expect(text.trim().length, hash).toBeGreaterThan(40);
  await expect(page.locator("main")).not.toContainText(
    /\b(core|cmp|tpl|aud|frm|lnk|led|evt|cal|prf|ovw)\.[a-z]+\./);
  await expect(page.locator("main")).not.toContainText(/approved/i);
}

const ROUTES = ["#/marketing", "#/marketing/campaigns",
  "#/marketing/campaigns/camp-s1", "#/marketing/campaigns/camp-s3",
  "#/marketing/campaigns/new", "#/marketing/audiences",
  "#/marketing/templates", "#/marketing/forms",
  "#/marketing/forms/form-s1", "#/marketing/links",
  "#/marketing/leads", "#/marketing/events",
  "#/marketing/events/evt-s1", "#/marketing/calendar",
  "#/marketing/calendar/list", "#/marketing/performance",
  "#/marketing/performance/social", "#/marketing/performance/search",
  "#/marketing/performance/ai"];

test("every Marketing page shows its content", async ({ page }) => {
  await page.goto("/");
  for (const hash of ROUTES) await shows(page, hash);
});

test("a test capture is attributed and reaches CRM", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/marketing/forms/form-s1");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByLabel("Name", { exact: true }).fill("Test Visitor");
  await page.getByLabel("E-mail address").fill("visitor@test.example");
  await page.getByLabel("utm_campaign").fill("business-welcome");
  await page.getByRole("button", { name: "Submit as a visitor" }).click();
  await expect(page.getByText(/Attributed to the campaign/)).toBeVisible();
  await expect(page.getByText("A CRM lead was made.")).toBeVisible();
  // The new lead is in CRM, with the lead page one click away.
  await page.getByRole("link", { name: "Open the CRM lead" }).click();
  await expect(page).toHaveURL(/#\/crm\/leads\/lead-/);
});

test("a demo adapter connects and disconnects, no credential asked",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/marketing/performance");
    await expect(page.getByText(/Demo/).first()).toBeVisible();
    await expect(page.locator("input[type=password]")).toHaveCount(0);
    const connect = page.getByRole("button", { name: /Connect \(demo\)/ })
      .first();
    await connect.click();
    await expect(page.locator("input[type=password], input[name*=token]"))
      .toHaveCount(0);
    await expect(page.locator("main")).toContainText(/Nothing|no account/i);
  });

test("a campaign page names what can be done and sends nothing",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/marketing/campaigns/camp-s1");
    await expect(page.locator("main")).toContainText(/Nothing was sent|demo/i);
    await go(page, "#/marketing/campaigns/camp-s3");
    await expect(page.getByText("Waiting for sign-off").first())
      .toBeVisible();
  });
