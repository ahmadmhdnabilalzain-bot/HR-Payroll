import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const clean = async (page: Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

const NOTE = "This is an in-house review and a mapping. It is not a " +
  "certification and no authority or bank has accepted it. " +
  "Independent testing is planned.";

async function asSeat(page: Page, seat: string): Promise<void> {
  await page.addInitScript((s) => {
    try { localStorage.setItem("signedIn", s); } catch { /* ignore */ }
  }, seat);
}

for (const seat of ["hr", "it"]) {
  test(`security-review-${seat}`, async ({ page }) => {
    await asSeat(page, seat);
    await page.goto("/#/security-review");
    await expect(page.getByRole("heading", { level: 1,
      name: "Security review" })).toBeVisible();
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(page.getByText("Rows by status")).toBeVisible();
    await clean(page);

    await page.goto("/#/security-review/list");
    await expect(page.getByRole("heading", { level: 1,
      name: "Requirement mapping" })).toBeVisible();
    await expect(page.getByText("Tenant isolation").first()).toBeVisible();
    await page.getByRole("button", { name: /^Planned, not claimed/ })
      .click();
    await expect(page.getByText("Penetration testing").first())
      .toBeVisible();
    await expect(page.getByText("Tenant isolation")).toHaveCount(0);
    await expect(page.getByText(NOTE).first()).toBeVisible();
    await clean(page);
  });
}
