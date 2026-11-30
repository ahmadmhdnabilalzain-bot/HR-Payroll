import { expect, test, type Page } from "@playwright/test";

/**
 * The messaging channel (LEDGER 24cw), one walk, desktop and phone. An
 * employee turns notices on for their own phone (a confirmation step),
 * asks the payslip bot and sees the message as it would arrive; HR reads
 * the delivery log, settles the status, opens the explain drawer and
 * sends a test notice; the employee turns it off; the IT manager is
 * turned away. Nothing is sent to anyone, and no amount appears.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("opt in, ask the bot, read the log, send a test, opt out",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");

    // HR's setup page says what it is, and that nobody has started.
    await go(page, "#/messaging/setup");
    await expect(h1(page)).toHaveText("Messaging channel");
    await expect(page.getByText("Demo channel: nothing is sent to anyone")
      .first()).toBeVisible();
    await expect(page.getByText(/Nobody has turned notices on yet/))
      .toBeVisible();
    await expect(page.getByText(/HR cannot turn a phone on/)).toBeVisible();

    // The employee's own switch, with a confirmation step.
    await asRole(page, /^Employee/);
    await go(page, "#/messaging");
    await expect(h1(page)).toHaveText("Message notices");
    const turnOn = page.getByRole("button", { name: "Turn on" });
    await page.getByLabel("Your phone number").fill("+971 50 000 0042");
    await expect(turnOn).toBeDisabled();
    await page.getByLabel(/I agree to receive payroll notices/).check();
    await page.getByLabel("Your phone number").fill("+971 50 123 4567");
    await turnOn.click();
    await expect(page.getByRole("alert")).toContainText("Use a demo number");
    await page.getByLabel("Your phone number").fill("+971 50 000 0042");
    await turnOn.click();
    await expect(page.getByTestId("msg-status"))
      .toContainText("Waiting for your confirmation");
    await page.getByLabel("Last four digits").fill("9999");
    await page.getByRole("button", { name: "Confirm and turn on" }).click();
    await expect(page.getByRole("alert")).toContainText("not the last four");
    await page.getByLabel("Last four digits").fill("0042");
    await page.getByRole("button", { name: "Confirm and turn on" }).click();
    await expect(page.getByTestId("msg-status")).toContainText("On");
    await expect(page.getByTestId("msg-consent"))
      .toContainText("msg-consent-1");

    // The bot: the message as it would arrive, a file name, a rule.
    await page.getByRole("button", { name: "Ask for my payslip" }).click();
    await expect(page.getByTestId("bot-message"))
      .toContainText("Your payslip for 2026-10 is ready");
    await expect(page.getByTestId("bot-file"))
      .toContainText(/^demo-file:payslip-2026-10-MSG-\d{4}\.pdf$/);
    await expect(page.getByTestId("bot-rule"))
      .toContainText("the day and month of your birth");
    await expect(page.locator("main")).not.toContainText(/AED\s*\d|\d,\d{3}/);

    // HR reads the log: queued, then delivered; the drawer says why.
    await asRole(page, /^HR manager/);
    await go(page, "#/messaging/log");
    await expect(h1(page)).toHaveText("Delivery log");
    await expect(page.getByTestId("msg-state").first()).toHaveText("Queued");
    await page.getByRole("button", { name: "Read delivery status" }).click();
    await expect(page.getByTestId("msg-state").first())
      .toHaveText("Delivered");
    await page.getByRole("button", { name: "Why this status" }).first()
      .click();
    await expect(page.getByRole("dialog")).toContainText("is Delivered");
    await page.getByRole("button", { name: /Close/ }).click();
    await expect(page.getByText("Consent record")).toBeVisible();

    // HR sends a test notice to the person who turned it on.
    await go(page, "#/messaging/setup");
    await page.getByRole("button", { name: "Send test notice" }).click();
    await expect(page.getByText(/Nothing was sent to anyone/).first())
      .toBeVisible();
    await go(page, "#/messaging/log");
    await expect(page.getByTestId("msg-state")).toHaveCount(2);

    // The employee turns it off at any time.
    await asRole(page, /^Employee/);
    await go(page, "#/messaging");
    await page.getByRole("button", { name: "Turn off" }).click();
    await expect(page.getByTestId("msg-status")).toContainText("Off");

    // The IT manager has no page here.
    await asRole(page, /^IT manager/);
    await go(page, "#/messaging/setup");
    await expect(h1(page)).not.toHaveText("Messaging channel");
  });
