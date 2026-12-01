import { expect, test, type Page } from "@playwright/test";

/*
 * Setup, Security, support access (HR grants and revokes). The support
 * seat is the first grant, so its id is "sup-1" (support-state.ts
 * nextSeatId: one more than the seats held). Runs on desktop and phone.
 */

const SEAT = "sup-1";
/* A refused page shows the outside screen, or the not-found screen when
 * the route is not one the shell knows (payments). Either is a refusal. */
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

test("support seat: reports only; pay refused; revoked", async ({ page }) => {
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
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await asSeat(page, `support:${SEAT}`, "/reports");

  /* Reports opens; pay run and payments are refused. */
  await expect(page.getByText(REFUSED)).toHaveCount(0);
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Sign in to" }))
    .toHaveCount(0);

  await page.goto("/?load=pay#/pay-run");
  await expect(page.getByText(REFUSED).first()).toBeVisible();
  await page.goto("/?load=pay2#/payments");
  await expect(page.getByText(REFUSED).first()).toBeVisible();

  /* HR revokes the seat. */
  await asSeat(page, "hr", "/setup/security/support");
  await page.getByRole("button", { name: "Revoke", exact: true }).click();
  await expect(page.getByText("Seat revoked. Support has no access from " +
    "now.")).toBeVisible();

  /* Support is refused reports now. */
  await asSeat(page, `support:${SEAT}`, "/reports");
  await expect(page.getByText(REFUSED).first()).toBeVisible();
});
