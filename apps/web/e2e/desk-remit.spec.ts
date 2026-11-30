import { expect, test, type Page } from "@playwright/test";

/**
 * The remittance split (LEDGER 24h): a person records their own
 * instruction for money after salary, sees the demo partner's sample
 * conversion and its working, and the office seats see counts only.
 * Nothing about pay changes and nothing moves. Runs on desktop and on
 * the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("remit: an instruction, the sample conversion, its working, counts",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await go(page, "#/desk/remit");
    await expect(page.getByRole("heading", { level: 1,
      name: "Remittance split" })).toBeVisible();
    await expect(page.getByText(/Counsel must check the labour-law and WPS/))
      .toBeVisible();
    await expect(page.getByText(/Demo adapter/)).toBeVisible();
    await page.getByLabel("How to split").selectOption("fixed");
    await page.getByLabel(/Beneficiary label/).fill("Mother");
    await page.getByRole("textbox", { name: "Amount in AED" }).fill("1000");
    await page.getByRole("button", { name: "Save instruction" }).click();
    await expect(page.getByText("Instruction saved.")).toBeVisible();
    const list = page.getByRole("list", { name: "My instructions" });
    await expect(list).toContainText("Mother, in INR");
    await expect(list).toContainText("22,275.00 INR");
    await page.getByRole("button",
      { name: "Why this figure: Converted (sample rate)" }).click();
    await expect(page.getByRole("dialog")).toContainText(
      "Less the partner's fee");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading",
      { name: "Use across the company" })).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
