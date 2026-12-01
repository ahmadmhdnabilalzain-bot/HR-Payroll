import { expect, test, type Page } from "@playwright/test";

/* Chat and messaging notices (switched, off by default). HR turns the
 * company switch on and sets routing and quiet hours. Each person opts
 * in on their own My notices page, with a confirmation; HR cannot opt
 * anyone in. Demo connectors only: nothing reaches anyone. */

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const asRole = async (page: Page, role: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: role }).click();
};
const CHAT = /Chat tool A/;

/** The company switch is the shared Setup row (FeatureRow). */
const ncRow = (page: Page) =>
  page.locator('[data-feature="notice-channels"]');

async function switchOnAsHr(page: Page): Promise<void> {
  await page.goto("/");
  await go(page, "#/notice-channels/setup");
  await ncRow(page).getByRole("button", { name: /: Off$/ }).click();
  await expect(ncRow(page).getByRole("button", { name: /: On$/ }))
    .toBeVisible();
}

/** The employee opts in to a connector on their own page, and confirms. */
async function optInAsEmployee(page: Page,
  channel: { region: RegExp; label: string; value: string;
    last4: string }): Promise<void> {
  await asRole(page, /Employee/);
  await go(page, "#/notice-channels");
  const sec = page.getByRole("region", { name: channel.region });
  await sec.getByLabel(channel.label).fill(channel.value);
  await sec.getByRole("checkbox", { name: /I want notices on this/ })
    .click();
  await sec.getByRole("button", { name: "Turn on", exact: true }).click();
  await sec.getByLabel("Last four characters").fill(channel.last4);
  await sec.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(sec.getByTestId("nc-mine")).toContainText("On since");
}
const CHAT_IN = { region: CHAT, label: "Your chat id", value: "CH-0001",
  last4: "0001" };
const SMS_IN = { region: /SMS/, label: "Your demo phone number",
  value: "+971 50 000 0001", last4: "0001" };

test("off: the log and mine routes show the not-on page", async ({ page }) => {
  await page.goto("/");
  for (const hash of ["#/notice-channels/log", "#/notice-channels"]) {
    await go(page, hash);
    await expect(h1(page)).toContainText("is not on for your company");
  }
});

test("HR turns the company switch on", async ({ page }) => {
  await switchOnAsHr(page);
  await expect(ncRow(page).getByRole("button", { name: /: On$/ }))
    .toBeVisible();
  await go(page, "#/notice-channels/log");
  await expect(h1(page)).not.toContainText("is not on for your company");
});

test("an employee opts in on My notices after a confirmation",
  async ({ page }) => {
    await switchOnAsHr(page);
    await asRole(page, /Employee/);
    await go(page, "#/notice-channels");
    await expect(page.getByText("Only you can turn a connector on or off. " +
      "HR cannot.")).toBeVisible();
    await optInAsEmployee(page, CHAT_IN);
  });

test("HR cannot opt a person in from the Setup page", async ({ page }) => {
  await switchOnAsHr(page);
  await go(page, "#/notice-channels/setup");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Turn on", exact: true }))
    .toHaveCount(0);
});

test("HR sets a quiet window on Setup and it saves", async ({ page }) => {
  await switchOnAsHr(page);
  await page.locator("#nc-q-from").selectOption("22:00");
  await page.locator("#nc-q-to").selectOption("07:00");
  await page.getByRole("button", { name: "Save routing and quiet hours" })
    .click();
  await expect(page.getByText("Saved. Nothing is sent to anyone."))
    .toBeVisible();
  await go(page, "#/notice-channels/log");
  await go(page, "#/notice-channels/setup");
  await expect(page.locator("#nc-q-from")).toHaveValue("22:00");
  await expect(page.locator("#nc-q-to")).toHaveValue("07:00");
});

test("the delivery log shows a line for a queued notice",
  async ({ page }) => {
    await switchOnAsHr(page);
    await optInAsEmployee(page, SMS_IN);
    await asRole(page, /HR manager/);
    await go(page, "#/notice-channels/setup");
    await page.locator("#nc-kind").selectOption({ label: "Test notice" });
    await page.getByRole("button", { name: "Queue notice" }).click();
    await expect(page.getByText(/Nothing was sent to anyone/).first())
      .toBeVisible();
    await go(page, "#/notice-channels/log");
    await expect(page.getByTestId("nc-log")).toContainText("Test notice");
  });

test("no visible text says approved", async ({ page }) => {
  await switchOnAsHr(page);
  for (const hash of ["#/notice-channels/setup", "#/notice-channels/log",
    "#/notice-channels"]) {
    await go(page, hash);
    await expect(h1(page)).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/approved/i);
  }
});
