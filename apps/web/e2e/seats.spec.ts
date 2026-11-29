import { expect, test, type Page } from "@playwright/test";

/* Seats (nav/seats.ts): existing employees signed in with an extra
 * seat. The sign-in screen lists them; each seat's Home shows its own
 * board; the seat opens the areas its job needs, and no pay. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function signIn(page: Page, who: RegExp, hash = "/"): Promise<void> {
  await page.goto(hash.startsWith("#") ? `/${hash}` : hash);
  await page.getByRole("button", { name: who }).click();
}

test("the sign-in screen lists the seat holders", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Staff with a seat" }))
    .toBeVisible();
  for (const n of ["Karim Saade", "Juma Al Zaabi", "Nimal Perera",
    "Sara Haddad", "Hessa Al Mheiri", "Emily Carter", "Grace Wanjiru",
    "Mariam Al Suwaidi", "Hamdan Al Dhaheri", "Youssef Adel"]) {
    await expect(page.getByRole("button", { name: new RegExp(
      `Sign in as ${n}`) })).toBeVisible();
  }
});

const HOMES: [RegExp, string, RegExp][] = [
  [/Sign in as Karim Saade/, "Finance officer", /Bank reconciliation/],
  [/Sign in as Nimal Perera/, "PRO coordinator", /PRO cases/],
  [/Sign in as Hessa Al Mheiri/, "Compliance officer", /Regulated roles/],
  [/Sign in as Mariam Al Suwaidi/, "Branch manager", /today/],
];
for (const [who, seat, tile] of HOMES) {
  test(`Home adapts to the seat: ${seat}`, async ({ page }) => {
    await signIn(page, who);
    await expect(page.getByRole("heading", { name: seat, exact: true })
      .first()).toBeVisible();
    await expect(page.getByRole("heading", { name: tile }).first())
      .toBeVisible();
    await expect(page.getByText("What this seat opens")).toBeVisible();
  });
}

test("a finance officer prepares the reconciliation but sees no pay run",
  async ({ page }) => {
    await signIn(page, /Sign in as Karim Saade/, "#/pay-run/recon");
    await expect(h1(page)).toHaveText("Bank reconciliation");
    await page.goto("/#/pay-run/review");
    await expect(h1(page)).toHaveText("This page is for HR");
    await page.goto("/#/pay-run/runs");
    await expect(h1(page)).toHaveText("This page is for HR");
  });

test("a PRO coordinator works the papers and sees no salary pages",
  async ({ page }) => {
    await signIn(page, /Sign in as Nimal Perera/, "#/people/papers/expiring");
    await expect(h1(page)).toHaveText("Documents expiring");
    await expect(page.getByRole("button", { name: "Start renewal" }).first())
      .toBeVisible();
    for (const h of ["#/pay-run/review", "#/people/papers/letters",
      "#/reports/summary", "#/reports/comp-plan"]) {
      await page.goto(`/${h}`);
      await expect(h1(page)).not.toHaveText(/Payslip|Letters|Summary/);
      await expect(page.getByText(/outside your view|This page is for HR/)
        .first()).toBeVisible();
    }
  });

test("switching seat from the person menu lands on that seat's Home",
  async ({ page }) => {
    await signIn(page, /Sign in as Fatima Al Ketbi/);
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemradio", { name: /^Compliance officer/ })
      .click();
    await expect(page.getByRole("heading", { name: "Compliance officer",
      exact: true }).first()).toBeVisible();
  });

test("the chairman reads the company status area by area, read only",
  async ({ page }) => {
    await signIn(page, /Sign in as Dr\. Sultan/);
    await expect(h1(page)).toHaveText("Company status");
    await expect(page.getByRole("heading", { name: "By area" }))
      .toBeVisible();
    const areas = page.getByRole("list", { name: "Areas" }).getByRole(
      "heading", { level: 3 });
    await expect(areas).toHaveCount(9);
    await expect(page.getByRole("main").getByRole("link")).toHaveCount(0);
  });
