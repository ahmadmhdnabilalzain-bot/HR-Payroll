import { expect, test, type Page } from "@playwright/test";

/**
 * Selective payments (PAY-049), one walk each size. HR picks a person,
 * sets an amount to pay now, and the salary file pays only that part:
 * the file total falls and the part held for later shows. HR releases
 * it (it is carried into the next run), takes the release back, then
 * the split. The IT manager is turned away.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).first().click();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

test("selective payments: split, release, take back", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await go(page, "#/selpay");
  await expect(h1(page)).toHaveText("Selective payments");
  await expect(page.getByText("No pay is split")).toBeVisible();
  const sums = page.getByTestId("selpay-sums");
  const before = await sums.innerText();
  const person = page.getByRole("combobox");
  const first = await person.locator("option").nth(1).getAttribute("value");
  await person.selectOption(first!);
  await page.getByLabel("Pay now, in AED").fill("1000");
  await expect(page.getByTestId("selpay-preview")).toContainText("1,000.00");
  await page.getByRole("button", { name: "Set the split" }).click();
  const row = page.getByTestId(`selpay-row-${first}`);
  await expect(row).toBeVisible();
  await expect(row).toContainText("Held for later");
  // The salary file now pays less; the held part shows.
  expect(await sums.innerText()).not.toBe(before);
  // Every figure opens its working.
  await row.locator("[data-explain-src^='selpay:']").first().click();
  await expect(page.getByRole("dialog")).toContainText("Paid now");
  await page.keyboard.press("Escape");
  // Release carries it to the next run.
  await row.getByRole("button", { name: "Release" }).click();
  await expect(row).toContainText("Carried into the next run");
  await expect(page.getByTestId("selpay-carried"))
    .not.toContainText("Nothing is carried");
  await row.getByRole("button", { name: "Take back the release" }).click();
  await expect(row).toContainText("Held for later");
  await row.getByRole("button", { name: "Take back", exact: true }).click();
  await expect(page.getByText("No pay is split")).toBeVisible();
  expect(await sums.innerText()).toBe(before);
});

test("the IT manager is turned away", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await asRole(page, /^IT/);
  await go(page, "#/selpay");
  await expect(page.getByRole("heading", { name: "Selective payments" }))
    .toHaveCount(0);
});
