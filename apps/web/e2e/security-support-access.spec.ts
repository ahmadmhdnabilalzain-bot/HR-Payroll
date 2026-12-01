import { expect, test, type Page } from "@playwright/test";

/*
 * Support access. HR turns the support-access feature on in Feature
 * switches (OFF by default), then grants a time-boxed reports seat.
 * The first grant is seat "sup-1" (support-state.ts nextSeatId: one
 * more than the seats held). A seat whose window has passed is refused
 * (the demo's day is fixed, so a past window is expired). Runs on
 * desktop and phone.
 */

const REFUSED =
  /^(This page is (outside your view|for )|This page does not exist)/;

/* Sets who is signed in, then loads the page fresh (a hash change alone
 * keeps the app's signed-out state, so the page must be reloaded). */
let loads = 0;
const asSeat = async (page: Page, word: string, hash: string):
  Promise<void> => {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), word);
  loads += 1;
  await page.goto(`/?load=${loads}#${hash}`);
};

const addDays = (day: string, n: number): string => {
  const ms = Date.parse(`${day}T00:00:00Z`) + n * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
};

const signOut = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
};

test("support seat: reports only; pay refused; expired and revoked refused",
  async ({ page }) => {
    await page.goto("/#/feature-switches");
    const sw = page.getByRole("button", { name: /^Support access:/ });
    await sw.click();
    await expect(sw).toHaveAttribute("aria-pressed", "true");

    /* HR grants a reports-read seat for seven days. */
    await page.goto("/#/setup/security/support");
    await page.getByRole("button", { name: "Grant a seat", exact: true })
      .click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByRole("checkbox", { name: "Reports (read only)" }))
      .toBeChecked();
    const from = await sheet.getByLabel("Starts").inputValue();
    await expect(sheet.getByLabel("Ends")).toHaveValue(addDays(from, 7));
    await sheet.getByLabel("Reason").fill("Quarterly vendor check");
    await sheet.getByRole("button", { name: "Grant seat", exact: true })
      .click();
    await expect(page.getByText("Quarterly vendor check")).toBeVisible();

    /* HR signs out; the support seat signs in. */
    await signOut(page);
    await asSeat(page, "support:sup-1", "/reports");

    /* Reports opens; pay run and payments are refused by URL. */
    await expect(page.getByText(REFUSED)).toHaveCount(0);
    await expect(page.locator("main h1").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sign in to" }))
      .toHaveCount(0);

    await page.goto("/?load=pay#/pay-run");
    await expect(page.getByText(REFUSED).first()).toBeVisible();
    await page.goto("/?load=pay2#/payments");
    await expect(page.getByText(REFUSED).first()).toBeVisible();

    /* HR revokes the seat; the seat is refused reports again. */
    await asSeat(page, "hr", "/setup/security/support");
    await page.getByRole("button", { name: "Revoke", exact: true }).click();
    await expect(page.getByText("Seat revoked. Support has no access from " +
      "now.")).toBeVisible();
    await asSeat(page, "support:sup-1", "/reports");
    await expect(page.getByText(REFUSED).first()).toBeVisible();

    /* HR grants a second seat whose window is already past: expired. */
    await asSeat(page, "hr", "/setup/security/support");
    await page.getByRole("button", { name: "Grant a seat", exact: true })
      .click();
    const second = page.getByRole("dialog");
    const today = await second.getByLabel("Starts").inputValue();
    await second.getByLabel("Starts").fill(addDays(today, -10));
    await second.getByLabel("Ends").fill(addDays(today, -3));
    await second.getByLabel("Reason").fill("Expired check");
    await second.getByRole("button", { name: "Grant seat", exact: true })
      .click();
    await expect(page.getByText("Expired check")).toBeVisible();
    await asSeat(page, "support:sup-2", "/reports");
    await expect(page.getByText(REFUSED).first()).toBeVisible();
    await asSeat(page, "hr", "/setup/security/support");
    /* The log tab's demo trial opens a reports page as the last seat
     * (the expired one): the log keeps the refusal and its reason. */
    await page.getByRole("tab", { name: "Access log" }).click();
    await page.getByRole("button", { name: "Open a reports page" }).click();
    await expect(page.getByText("Refused: the seat has expired").first())
      .toBeVisible();
  });
