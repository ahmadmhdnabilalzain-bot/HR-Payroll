import { expect, test, type Page } from "@playwright/test";

/**
 * GCC nationals' home-country pension (UAE-015). Off by default; with
 * Compute pension on, the worked example computes Bahrain and Oman as
 * we read it and keeps Kuwait and Qatar Not computed, with a reason.
 * The pay run headline does not move.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const BANNED = /\bcomplies\b|\bcompliant\b|\bapproved\b/;
const turnOn = async (page: Page): Promise<void> => {
  await page.goto("/#/paypolicy");
  await page.getByRole("checkbox", { name: /Compute pension/ }).check();
  await page.getByRole("button", { name: "Save pension settings" })
    .click();
  await go(page, "#/intel/pension");
};
const example = (page: Page) => page.locator("[data-gcc-example]");
const pick = async (page: Page, label: string, wage = "10000") => {
  await page.getByLabel("Worked example: home country")
    .selectOption({ label });
  await page.getByLabel("Worked example: monthly wage (AED)").fill(wage);
};

test("off by default: the note shows and no figure is computed",
  async ({ page }) => {
    await page.goto("/#/intel/pension");
    const sec = page.locator("[data-gcc-records]");
    await expect(sec).toBeVisible();
    await expect(sec.getByText(
      "Compute pension is off, so nothing is computed.").first())
      .toBeVisible();
    await expect(example(page)).toContainText(
      "Worked example, not a person on your payroll");
    await expect(page.getByLabel("Worked example: home country"))
      .toBeDisabled();
    await expect(example(page).locator("table")).toHaveCount(0);
    expect((await sec.innerText()).toLowerCase()).not.toMatch(BANNED);
  });

test("on: Bahrain computes as we read it; Kuwait and Qatar do not",
  async ({ page }) => {
    await turnOn(page);
    await pick(page, "Bahrain");
    await expect(example(page).locator("tr[data-status=computed]"))
      .toBeVisible();
    await expect(example(page).getByText(/as we read it/i).first())
      .toBeVisible();
    for (const c of ["Kuwait", "Qatar"]) {
      await pick(page, c);
      const row = example(page).locator("tr[data-status=not-computed]");
      await expect(row).toBeVisible();
      await expect(row).toContainText("Not computed");
      await expect(row).toContainText(/\b(KD|QR)\b/);
    }
    const text = (await page.locator("main").innerText()).toLowerCase();
    expect(text).not.toMatch(BANNED);
  });

test("on: the pay run headline is unchanged", async ({ page }) => {
  await turnOn(page);
  await go(page, "#/pay-run/review");
  await expect(page.getByText(/933,730\.94/).first()).toBeVisible();
});

test("Arabic: the section heading is in Arabic", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("prefs", JSON.stringify({ lang: "ar",
      theme: "light" }));
  });
  await page.goto("/#/intel/pension");
  await expect(page.locator("html[lang=ar]")).toHaveCount(1);
  const h = page.locator("[data-gcc-records] #gcc-rec-h");
  await expect(h).toBeVisible();
  await expect(h).toHaveText(/[؀-ۿ]/);
  const text = await page.locator("[data-gcc-records]").innerText();
  expect(text).not.toMatch(BANNED);
});
