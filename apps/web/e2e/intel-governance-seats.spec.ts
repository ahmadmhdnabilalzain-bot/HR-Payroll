import { expect, test, type Page } from "@playwright/test";

/* Governance by seat: the finance officer reads payroll checks only; the
 * chairman shell stays on Company status. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function signIn(page: Page, who: RegExp): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: who }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("the finance officer settles payroll checks and sees nothing else",
  async ({ page }) => {
    await signIn(page, /Sign in as Karim Saade/);
    await go(page, "#/intel/fraud");
    await expect(h1(page)).toHaveText("Payroll checks");
    await expect(page.locator("ul li h3 a")).toHaveCount(5);
    await go(page, "#/item/gov/f.shared-iban.emp-020.emp-025");
    await expect(h1(page)).toHaveText("Two people are paid to one account");
    for (const path of ["binder", "step-up", "law", "routing", "settings"]) {
      await go(page, `#/intel/${path}`);
      await expect(page.getByRole("heading", { name: "Open a case" }))
        .toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Numbers" }))
        .toHaveCount(0);
      await expect(page.getByRole("heading", { name: "Tracked sources" }))
        .toHaveCount(0);
    }
  });

test("a seat holder named in a check cannot open it", async ({ page }) => {
  // Youssef Adel is named in the seed check and holds no finance seat.
  await signIn(page, /Sign in as Youssef Adel/);
  await go(page, "#/item/gov/f.shared-iban.emp-020.emp-025");
  await expect(page.getByRole("heading", { name: "Item not available" }))
    .toBeVisible();
  await go(page, "#/intel/fraud");
  await expect(page.getByRole("heading", { name: "Payroll checks" }))
    .toHaveCount(0);
});

test("the chairman's shell shows Company status only: no governance page",
  async ({ page }) => {
    // The grant lists approval speed (nav/seats.ts), but the shell keeps
    // the read-only chairman on Company status for every address, so no
    // governance page can be reached from that seat today.
    await signIn(page, /Sign in as Dr\. Sultan/);
    for (const path of ["latency", "fraud", "binder"]) {
      await go(page, `#/intel/${path}`);
      await expect(h1(page)).toHaveText("Company status");
      await expect(page.getByRole("heading", { name: "Open a case" }))
        .toHaveCount(0);
    }
  });
