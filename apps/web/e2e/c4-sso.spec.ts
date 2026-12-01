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

const SSO = "#/setup/access/sso";
const SIGN_IN = "Sign in with your company account " +
  "(Demo identity provider)";

/** Pick one demo account at the identity provider and return. */
async function tryAccount(page: Page, account: string): Promise<void> {
  await page.getByRole("button", { name: account }).click();
  await page.getByRole("button", { name: "Return to the product" }).click();
}

test("HR tests single sign-on: each refusal shows its reason", async ({
  page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "sso", "Single sign-on");
  await go(page, SSO);
  await page.getByRole("checkbox", { name: "Single sign-on on" }).check();
  await expect(page.getByText(/People can sign in with their company/))
    .toBeVisible();
  await page.getByRole("button", { name: "Test sign-in" }).click();
  await expect(page.getByRole("heading", {
    name: "Demo identity provider" })).toBeVisible();

  const refusals: [string, string][] = [
    ["Not in the directory",
      "Refused: the account is not in the directory."],
    ["Mapped but disabled", "Refused: the person is disabled."],
    ["Outside the allowed domains",
      "Refused: the domain is not allowed."],
  ];
  for (const [account, reason] of refusals) {
    await tryAccount(page, account);
    await expect(page.getByText(reason, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
  }
  await tryAccount(page, "Mapped and active");
  await expect(page.getByText(
    "Allowed: the account matches a person who is active.",
    { exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Sign-in log" })
    .getByText("Refused", { exact: true })).toHaveCount(3);
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("heading", {
    name: "Demo identity provider" })).toHaveCount(0);
  await clean(page);
});

test("required sign-in: break-glass rule, then a mapped sign-in", async ({
  page }) => {
  test.setTimeout(120000);
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "sso", "Single sign-on");
  await go(page, SSO);
  await page.getByRole("checkbox", { name: "Single sign-on on" }).check();
  await page.getByLabel("Break-glass account").selectOption({ index: 1 });
  await page.getByRole("checkbox", { name: "Require single sign-on" })
    .check();
  await expect(page.getByText(/An HR administrator who can still sign in/))
    .toBeVisible();

  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await page.getByRole("button", { name: SIGN_IN }).click();
  await expect(page.getByRole("heading", {
    name: "Demo identity provider" })).toBeVisible();
  await tryAccount(page, "Mapped and active");
  await expect(page.getByRole("button", { name: SIGN_IN })).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
  await clean(page);
});

test("the employee seat cannot open the single sign-on page", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "sso", "Single sign-on");
  await signInAs(page, "employee");
  await page.evaluate((h) => { location.hash = h; }, SSO);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Single sign-on",
    exact: true })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Single sign-on on" }))
    .toHaveCount(0);
  await clean(page);
});

test("the IT seat is refused the single sign-on page by URL", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "sso", "Single sign-on");
  await signInAs(page, "it");
  await page.evaluate((h) => { location.hash = h; }, SSO);
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Single sign-on",
    exact: true })).toHaveCount(0);
  await expect(page.getByRole("checkbox", { name: "Single sign-on on" }))
    .toHaveCount(0);
  await clean(page);
});

test("the General manager seat can open the single sign-on page", async ({
  page }) => {
  await page.goto("/");
  await signInAs(page, "hr");
  await switchOn(page, "sso", "Single sign-on");
  await signInAs(page, "gm");
  await go(page, SSO);
  await expect(page.getByRole("checkbox", { name: "Single sign-on on" }))
    .toBeVisible();
  await clean(page);
});
