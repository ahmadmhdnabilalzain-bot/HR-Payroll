import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * A recurring journal's run and its reversal (LEDGER 24dm, review round 2).
 * One walk for HR and the General manager, on desktop and phone:
 * - HR saves a template and runs it: the journal waits for sign-off.
 * - While it waits, the run offers no Reverse.
 * - The General manager signs the run's journal off.
 * - HR reverses the run once; the second Reverse is not offered.
 * - Hide amounts masks every figure in the run list.
 * Locked-period refusal is covered by the unit tests (books-recurring).
 */
const RUN = "2026-10";

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function toggleAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

test("a run waits for sign-off, is reversed once, and masks amounts",
  async ({ page }, info) => {
    const phone = info.project.name === "phone";
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));

    // HR saves a template that is due, then runs it.
    await page.goto("/#/books/recurring/new");
    await page.locator("#r-name").fill("Walk rent");
    await page.locator("#r-memo").fill("Walk rent for the month");
    await page.locator("#r-reason").fill("Booked by hand in the walk");
    await page.locator("#r-start").fill(RUN);
    // Day 1 of the month: due on the demo's clock, unlike the last day.
    await page.locator("#r-rule").selectOption("day");
    await page.locator("#r-day").fill("1");
    await page.locator("#r-acct-0").selectOption("6130");
    await page.locator("#r-dr-0").fill("100.00");
    await page.locator("#r-acct-1").selectOption("2020");
    await page.locator("#r-cr-1").fill("100.00");
    await page.getByRole("button", { name: "Save the template" }).click();

    await page.goto("/#/books/recurring");
    await page.getByRole("button", { name: "Run due journals" }).click();
    await expect(page.getByRole("status").filter({ hasText:
      /Prepared \d+ journal/ }).first()).toBeVisible();
    const runs = page.getByRole("list", { name: "Runs and reversals" })
      .first();
    await expect(runs.getByText(`${RUN}: waiting for sign-off`))
      .toBeVisible();
    // While it waits, no Reverse is offered.
    await expect(page.getByRole("button", { name: `Reverse ${RUN}` }))
      .toHaveCount(0);

    // The General manager signs the run's journal off.
    await asRole(page, /^General manager/);
    await page.goto("/#/ledger/journals");
    await page.getByRole("link", { name: /Walk rent/ }).first().click();
    await page.getByRole("button", { name: "Sign off" }).click();

    // HR reverses the run once.
    await asRole(page, /^HR/);
    await page.goto("/#/books/recurring");
    await page.getByRole("button", { name: `Reverse ${RUN}` }).click();
    await expect(page.getByText(`${RUN}: reversed`)).toBeVisible();
    // A second reversal of the same run is not offered at all.
    await expect(page.getByRole("button", { name: `Reverse ${RUN}` }))
      .toHaveCount(0);

    // Hide amounts masks every figure, the run list included.
    await toggleAmounts(page, phone);
    await page.goto("/#/books/recurring");
    const list = page.getByRole("list", { name: "Runs and reversals" })
      .first();
    expect(findMoney(await list.innerText())).toEqual([]);
    expect(errors).toEqual([]);
  });
