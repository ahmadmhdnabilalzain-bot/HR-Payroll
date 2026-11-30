import { expect, test, type Page } from "@playwright/test";

/**
 * Recurring and unit pay, and contributions by days worked (LEDGER
 * 24da, gaps 28 and 31). HR creates, changes and ends an element; the
 * next run reads the elements only once the switch is on; every figure
 * opens its working; the contribution lines stay "Not computed" with
 * the reason; Hide amounts masks the pages; the IT seat is turned away.
 * Desktop and phone.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("create, change and end an element; the next run reads it only " +
  "when on", async ({ page }, info) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await go(page, "#/payelements");
  await expect(h1(page)).toHaveText("Recurring and unit pay");
  await expect(page.getByText(/^Off: the next run does not read them/))
    .toBeVisible();
  await expect(page.getByText(/nothing here reaches the next run/))
    .toBeVisible();

  await page.getByRole("link", { name: "New pay element" }).click();
  await expect(h1(page)).toHaveText("New pay element");
  await page.getByLabel("Person").selectOption({ index: 2 });
  await page.getByLabel("Name of the element").fill("Retention");
  await page.getByLabel("Kind").selectOption("recurring");
  await page.getByLabel("Amount each time (AED)").fill("0");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert")).toContainText("above 0");
  await page.getByLabel("Amount each time (AED)").fill("1250.50");
  await page.getByLabel("How often").selectOption("half-yearly");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(h1(page)).toHaveText("PE-0005: Retention");
  await expect(page.getByText("Paid every half year from November 2026"))
    .toBeVisible();

  await page.getByRole("link", { name: "Change" }).click();
  await page.getByLabel("Name of the element").fill("Retention pay");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(h1(page)).toHaveText("PE-0005: Retention pay");
  await expect(page.getByText(/^Changed by /)).toBeVisible();

  // Its figure in the next run opens its working.
  await page.locator("[data-explain-src^='payelement:PE-0005']").first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Amount each time");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByLabel("Last month paid").fill("2027-05");
  await page.getByRole("button", { name: "End after this month" }).click();
  await expect(page.getByText("Ended after May 2027").first())
    .toBeVisible();
  await expect(page.getByRole("link", { name: "Change" })).toHaveCount(0);

  // On: the next run lists what is due in November.
  await go(page, "#/payelements");
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("On: the next run reads the elements due " +
    "in November 2026.")).toBeVisible();
  await expect(page.getByText("Added to gross pay in November 2026"))
    .toBeVisible();
  await expect(page.getByText(/^Version 1, saved by /)).toBeVisible();

  // Hide amounts masks every figure (the toggle is in the desktop top
  // bar; the phone's is covered by the leak scan).
  if (info.project.name !== "desktop") return;
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
  await page.getByRole("button", { name: /Show amounts/ }).first().click();
});

test("contribution lines by days worked stay Not computed with the " +
  "reason", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await go(page, "#/payelements/contributions");
  await expect(h1(page)).toHaveText("Contributions by days worked");
  await expect(page.getByText(/^Off: the lines are not shown/))
    .toBeVisible();
  await expect(page.getByText("Partial month method: full-month")
    .first()).toBeVisible();
  await page.getByRole("button", { name: "Turn on" }).click();
  await expect(page.getByText("Not computed").first()).toBeVisible();
  await expect(page.getByText(/Contribution salary base: no source/)
    .first()).toBeVisible();
  await page.getByRole("button", { name: "How this is worked out" })
    .first().click();
  await expect(page.getByRole("dialog")).toContainText("Art 5(2)");
  await page.keyboard.press("Escape");
  // A what-if part month: the days are counted.
  await page.getByLabel("Joining or last day").fill("2026-10-19");
  await expect(page.getByText("13 of 31 days").first()).toBeVisible();
  await page.getByLabel("Read under").selectOption("gcc-national");
  await expect(page.getByText(/GCC nationals working in the UAE/).first())
    .toBeVisible();
});

test("the IT seat sees no pay here", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /^IT manager/);
  await go(page, "#/payelements");
  await expect(h1(page)).not.toHaveText("Recurring and unit pay");
  await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
});
