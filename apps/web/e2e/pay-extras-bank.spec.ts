import { expect, test, type Page } from "@playwright/test";

/**
 * Direct bank payment status (module "bank-status"). The switch is on
 * for one visit with ?on=bank-status. The "Payment status" tab and
 * #/bankchan/status show only when it is on; the page says "Demo
 * connector" and nothing is sent by this page. HR turns Direct bank
 * payment on, sends a supplier batch over the Demo channel, and the
 * batch shows on the status page. The IT manager gets no pay. Runs on
 * desktop and phone: the role is set by the sign-in key.
 */
const ON = "/?on=bank-status";

/** Sets the role by the sign-in key, then reloads the same address. */
async function as(page: Page, role: string, url: string): Promise<void> {
  await page.goto(url);
  await page.evaluate((r) => { localStorage.setItem("signedIn", r); }, role);
  await page.reload();
}

/** Turns the feature's Setup row on as HR (Feature switches page). */
async function rowOn(page: Page, title: string): Promise<void> {
  await as(page, "hr", "/?on=bank-status#/feature-switches");
  await page.getByRole("button", { name: `${title}: Off` }).click();
  await expect(page.getByRole("button", { name: `${title}: On` }))
    .toBeVisible();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("status: the tab, Demo connector, turn on, a sent batch shows",
  async ({ page }) => {
    await rowOn(page, "Direct bank payment status");
    await as(page, "hr", `${ON}#/bankchan`);
    await expect(page.getByRole("heading", { level: 1,
      name: "Bank channel" })).toBeVisible();
    await page.getByRole("link", { name: "Payment status", exact: true })
      .click();
    await expect(page.getByText(/^Demo connector\./)).toBeVisible();
    await expect(page.getByText("Direct bank payment is off."))
      .toBeVisible();

    await page.getByRole("button", { name: "Turn on Direct bank payment" })
      .click();
    await expect(page.getByText(/^Direct bank payment is on\./))
      .toBeVisible();
    await expect(page.getByText(
      "No batch has been sent to the Demo connector yet.")).toBeVisible();

    await go(page, "#/bankchan/supplier/batch-s2");
    await page.getByRole("button", { name: "Send over the Demo channel" })
      .click();
    await go(page, "#/bankchan/status");
    const batch = page.getByRole("region", { name: /^Batch / });
    await expect(batch).toBeVisible();
    await expect(batch).toContainText("Sent to the Demo connector");
    await expect(page.getByText(
      "No batch has been sent over the Demo channel yet.")).toHaveCount(0);

    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
  });

test("status: with the switch off there is no tab and the page is not on",
  async ({ page }) => {
    await page.goto("/#/bankchan");
    await expect(page.getByRole("heading", { level: 1,
      name: "Bank channel" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Payment status",
      exact: true })).toHaveCount(0);

    await page.goto("/#/bankchan/status");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await expect(page.getByText(/^Demo connector\./)).toHaveCount(0);
  });

test("status: the IT manager is refused the status page",
  async ({ page }) => {
    await rowOn(page, "Direct bank payment status");
    await as(page, "it", `${ON}#/bankchan/status`);
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText(/^This page is (for |outside your view)/);
    await expect(page.getByText(/^Demo connector\./)).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Payment status",
      exact: true })).toHaveCount(0);
  });
