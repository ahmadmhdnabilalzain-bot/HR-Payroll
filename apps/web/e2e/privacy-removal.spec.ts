import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Removal on request (LEDGER 24dc): a client policy setting, off by
 * default. Off: the erasure request explains the policy and nothing
 * changes. On (HR asks, the General manager signs off): the request
 * goes HR then General manager, then the person is anonymised; pay
 * figures stay, masked for IT.
 */
const clean = async (page: Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

const as = async (page: Page, role: RegExp) => {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name: role }).first().click();
};

const main = (page: Page) => page.getByRole("main");

test("removal-off-explains-and-changes-nothing", async ({ page }) => {
  await page.goto("/#/setup/privacy/requests/dsr-003");
  await expect(page.getByRole("button", { name: "Mark as answered" }))
    .toBeVisible();
  await main(page).getByRole("tab", { name: "Removal" }).click();
  await expect(page.getByText(/removal on request is off, so nothing/))
    .toBeVisible();
  await clean(page);
  await page.getByRole("link", { name: "Open Removal on request" }).click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Removal on request" })).toBeVisible();
  await expect(page.getByText("Setting: Off")).toBeVisible();
  await clean(page);
  await page.goto("/#/setup/privacy/register");
  await expect(page.getByRole("heading", { level: 1,
    name: "Personal data kept" })).toBeVisible();
  await expect(page.getByText("If removal is asked")).toHaveCount(0);
});

test("removal-on-chain-anonymises", async ({ page }) => {
  await page.goto("/#/setup/privacy/removal");
  await page.getByLabel("Reason").fill("The client's policy allows it");
  await page.getByRole("button", { name: "Ask to turn it on" }).click();
  await expect(page.getByText(/asked to turn it on on/)).toBeVisible();

  await as(page, /^General manager/);
  await page.goto("/#/setup/privacy/removal");
  await main(page).getByRole("button", { name: "Sign off",
    exact: true }).click();
  await expect(page.getByText("Setting: On")).toBeVisible();
  await expect(page.getByText(/signed off by/i).first()).toBeVisible();
  await clean(page);

  await page.goto("/#/setup/privacy/register");
  // A column head: hidden in the phone's card layout, so attached.
  await expect(page.getByText("If removal is asked").first())
    .toBeAttached();

  await as(page, /^HR manager/);
  await page.goto("/#/setup/privacy/requests/dsr-003");
  await expect(page.getByText("Waiting for HR to sign off the removal."))
    .toBeVisible();
  await expect(page.getByText("What removal would change and keep"))
    .toBeVisible();
  await page.getByRole("button", { name: "Sign off removal" }).click();
  await expect(page.getByText(/HR signed off\. Waiting for the General/))
    .toBeVisible();

  await as(page, /^General manager/);
  await page.goto("/#/setup/privacy/requests/dsr-003");
  await page.getByRole("button", { name: "Sign off removal" }).click();
  await expect(page.getByText("Removed. The person now shows as " +
    "Former employee 0014.")).toBeVisible();
  await expect(main(page).getByText("Whitfield")).toHaveCount(0);
  await page.getByRole("button", { name: "How this is worked out" })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await clean(page);

  await page.goto("/#/setup/privacy/requests");
  await page.getByRole("button", { name: /^Answered/ }).click();
  await expect(page.getByText("Removed: Former employee 0014").first())
    .toBeVisible();

  await as(page, /^IT manager/);
  await page.goto("/#/setup/privacy/requests/dsr-003");
  await expect(page.getByText("Net pay kept")).toBeVisible();
  await expect(main(page).getByText(/20,758\.07/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sign off removal" }))
    .toHaveCount(0);
});
