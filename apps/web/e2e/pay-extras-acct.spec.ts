import { expect, test, type Page } from "@playwright/test";

/**
 * Pay to several accounts (ROW 3, module "acct-split"). The switch is
 * on for one visit with ?on=acct-split. The employee asks for a split
 * on #/acct-split-me; HR turns the setting on, signs off on #/acct-split
 * and picks the pay month; the General manager, neither the requester
 * nor HR, gives the second sign-off. Refusals: the wrong role on each
 * route, a bad account, and the switch off. Runs on desktop and phone:
 * the role is set by the sign-in key, not the avatar menu.
 */
const ON = "/?on=acct-split";
const MAIN_IBAN = "AE070331234567890123456";
const EXTRA_IBAN = "AE490339876543210987654";
/** The shell's refusal title by URL: "This page is for ..." or the
 * "outside your view" wording. */
const REFUSED = /^This page is (for |outside your view)/;

/** Sets the role by the sign-in key, then reloads the same address. */
async function as(page: Page, role: string, url: string): Promise<void> {
  await page.goto(url);
  await page.evaluate((r) => { localStorage.setItem("signedIn", r); }, role);
  await page.reload();
}

/** Turns the feature's Setup row on as HR (Feature switches page). */
async function rowOn(page: Page, title: string): Promise<void> {
  await as(page, "hr", "/?on=acct-split#/feature-switches");
  await page.getByRole("button", { name: `${title}: Off` }).click();
  await expect(page.getByRole("button", { name: `${title}: On` }))
    .toBeVisible();
}

/** The employee fills a main account and one extra account, then sends. */
async function askForSplit(page: Page, mainIban = MAIN_IBAN): Promise<void> {
  await as(page, "employee", `${ON}#/acct-split-me`);
  await expect(page.getByRole("heading", { level: 1,
    name: "Pay to several accounts" })).toBeVisible();
  await page.getByLabel("Name for this account").first().fill("Salary");
  await page.getByLabel("Account holder name").first().fill("Demo Holder");
  await page.getByLabel("Bank name").first().fill("Demo Bank");
  await page.getByLabel("IBAN (UAE, 23 characters)").first()
    .fill(mainIban);
  await page.getByLabel("Routing code (9 digits)").first()
    .fill("123456789");
  const extra = page.getByRole("group", { name: "Extra account 1" });
  await extra.getByLabel("Name for this account").fill("Savings");
  await extra.getByLabel("Account holder name").fill("Demo Holder");
  await extra.getByLabel("Bank name").fill("Demo Bank");
  await extra.getByLabel("IBAN (UAE, 23 characters)").fill(EXTRA_IBAN);
  await extra.getByLabel("Routing code (9 digits)").fill("123456789");
  await extra.getByLabel("Amount (AED)").fill("100");
  await page.getByRole("button", { name: "Send the request" }).click();
}

test("split: HR turns it on, the employee asks, HR signs off, a second " +
  "person signs off",
  async ({ page }) => {
    await rowOn(page, "Pay to several accounts");
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await as(page, "hr", `${ON}#/acct-split`);
    await expect(page.getByRole("heading", { level: 1,
      name: "Pay to several accounts" })).toBeVisible();
    await expect(page.getByText("Off: no split applies anywhere."))
      .toBeVisible();
    await page.getByRole("button", { name: "Turn on", exact: true })
      .click();
    await expect(page.getByText("On: employees can ask for a split."))
      .toBeVisible();

    await askForSplit(page);
    await expect(page.getByText("The request is with HR.")).toBeVisible();
    await expect(page.getByRole("list").filter({ hasText:
      "Waiting for HR sign-off" })).toBeVisible();

    await as(page, "hr", `${ON}#/acct-split`);
    await page.getByLabel("Takes effect in pay month (YYYY-MM)")
      .fill("2026-12");
    await page.getByRole("button", { name: "HR sign-off" }).click();
    await expect(page.getByText("Held: waiting for a second person"))
      .toBeVisible();
    await expect(page.getByText(/A change of bank details is held/))
      .toBeVisible();

    await as(page, "gm", `${ON}#/acct-split`);
    await page.getByRole("button", { name: "Second sign-off" }).click();
    await expect(page.getByText("Status: In force")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pay file lines" }))
      .toBeVisible();

    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });

test("split: the employee is outside HR's page and HR outside the " +
  "employee's",
  async ({ page }) => {
    await rowOn(page, "Pay to several accounts");
    await as(page, "employee", `${ON}#/acct-split`);
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText(REFUSED);
    await expect(page.getByRole("button", { name: "HR sign-off" }))
      .toHaveCount(0);

    await as(page, "hr", `${ON}#/acct-split-me`);
    await expect(page.getByRole("heading", { level: 1 }))
      .toHaveText(REFUSED);
    await expect(page.getByRole("button", { name: "Send the request" }))
      .toHaveCount(0);
  });

test("split: a bad account is refused and nothing is queued",
  async ({ page }) => {
    await rowOn(page, "Pay to several accounts");
  await as(page, "hr", `${ON}#/acct-split`);
  await page.getByRole("button", { name: "Turn on", exact: true }).click();
  await expect(page.getByText("On: employees can ask for a split."))
    .toBeVisible();

  await askForSplit(page, "AE070331234567890123457");
  await expect(page.getByRole("alert").filter({ hasText:
    "The check digits do not match this IBAN." })).toBeVisible();
  await expect(page.getByText("No requests yet.")).toBeVisible();
  await expect(page.getByText("The request is with HR.")).toHaveCount(0);
});

test("split: HR who signed off cannot give the second sign-off",
  async ({ page }) => {
    await rowOn(page, "Pay to several accounts");
    await as(page, "hr", `${ON}#/acct-split`);
    await page.getByRole("button", { name: "Turn on", exact: true })
      .click();
    await askForSplit(page);
    await as(page, "hr", `${ON}#/acct-split`);
    await page.getByRole("button", { name: "HR sign-off" }).click();
    await expect(page.getByText("Held: waiting for a second person"))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Second sign-off" }))
      .toHaveCount(0);
  });

test("split: with the switch off there is no entry and the page is not on",
  async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText("Several accounts", { exact: true }))
      .toHaveCount(0);

    await page.goto("/#/acct-split");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
    await as(page, "employee", "/#/acct-split-me");
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("is not on for your company");
  });
