import { expect, test, type Page } from "@playwright/test";

/* From a browser that never signed in (the opening already seen):
 * the owner's question, end to end. Sign in as an employee, open an HR
 * page by its link, ask for access, and have the line manager, HR and
 * IT sign it in turn; the audit trail names each of them. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function switchTo(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("employee-asks-for-access-three-people-sign", async ({ page }) => {
  await page.goto("/#/people/moves/requisitions");
  await expect(h1(page)).toHaveText("Sign in to Zarqan Demo Bank");
  await expect(page.getByText("Demo sign-in: no password needed."))
    .toBeVisible();
  await page.getByRole("button", { name: /Sign in as Jose Reyes/ }).click();
  /* The deep link opens: not Jose's page, and not a dead end. */
  await expect(h1(page)).toHaveText("This page is for HR");
  await expect(page.getByRole("button", { name: /Signed in as Jose Reyes/ }))
    .toBeVisible();
  await page.getByRole("link", { name: "Request access or a role change" })
    .click();
  await expect(h1(page)).toHaveText("Request access or a role change");
  // Scoped to the page: the open tab takes the page's heading as its
  // name, so the same words are also on a tab button.
  await page.getByRole("main").getByRole("button", {
    name: "Request access or a role change" }).click();
  await page.getByLabel("Why you need it").fill("Cover for the payroll");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText(/Waiting for Arjun Menon/).first())
    .toBeVisible();
  await switchTo(page, /Team manager/);
  await page.goto("/#/home/sign");
  await expect(h1(page)).toHaveText("Access requests to sign");
  await page.getByRole("button", { name: "Sign", exact: true }).click();
  /* HR's step is a decision on HR's Home, like any other; once signed,
   * HR's Home still lists it, now waiting for IT. */
  await switchTo(page, /HR manager/);
  await page.goto("/#/home");
  await page.locator("li", { hasText: "HR signs (step 2" })
    .getByRole("link").first().click();
  await page.getByRole("link", { name: "Open the record" }).click();
  await expect(h1(page)).toHaveText("Access requests to sign");
  await page.getByRole("button", { name: "Sign", exact: true }).click();
  await page.goto("/#/home");
  /* The rest of Home lists it as a row that is not HR's to sign: it
   * says who it now waits for, where it used to say "Open". */
  await page.getByText("All priorities and the rest of Home",
    { exact: true }).click();
  const row = page.locator("li", { hasText: "IT signs (step 3" });
  await expect(row.getByText("Waiting for Vikram Rao, IT manager",
    { exact: true })).toBeVisible();
  await expect(page.locator("li", { hasText: "HR signs (step 2" }))
    .toHaveCount(0);
  await switchTo(page, /IT manager/);
  await page.goto("/#/home/sign");
  await page.getByRole("button", { name: "Sign", exact: true }).click();
  await switchTo(page, /HR manager/);
  await page.goto("/#/reports/audit");
  for (const name of ["Arjun Menon", "Fatima Al Ketbi", "Vikram Rao"]) {
    await expect(page.getByText(new RegExp(`^${name} signed Jose ` +
      "Reyes's access request")).first()).toBeVisible();
  }
  /* Sign out lands on the sign-in screen; the story stays. */
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(h1(page)).toHaveText("Sign in to Zarqan Demo Bank");
});

test("the-chairman-sees-one-read-only-board", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Sign in as Dr. Sultan Al Owais/ })
    .click();
  await expect(h1(page)).toHaveText("Company status");
  await expect(page.getByText("Waiting on the General manager"))
    .toBeVisible();
  await expect(page.getByText("Audit trail")).toBeVisible();
  /* Read only: two buttons, Hide amounts (a display choice) and Sign out. */
  await expect(page.getByRole("button")).toHaveCount(2);
  const tile = page.getByRole("listitem").filter({
    hasText: "Hiring budget left" });
  await expect(tile).toContainText(/AED\s*[\d,]+/);
  await page.getByRole("button", { name: "Hide amounts" }).click();
  await expect(tile).not.toContainText(/[\d,]{4,}/);
  await expect(page.getByRole("button", { name: "Show amounts" }))
    .toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(h1(page)).toHaveText("Sign in to Zarqan Demo Bank");
});

for (const name of ["Nimal Perera", "Rafiq Hossain", "Shamma Al Zaabi"]) {
  test(`other-staff-${name.split(" ")[0]!.toLowerCase()}-signs-in`,
    async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: new RegExp(`Sign in as ` +
        name) }).click();
      await expect(page.getByRole("button",
        { name: new RegExp(`Signed in as ${name}`) })).toBeVisible();
      await expect(h1(page)).toBeVisible();
      for (const hash of ["#/me/payslips", "#/me/hr-requests",
        "#/me/access-request"]) {
        await page.goto(`/${hash}`);
        await expect(h1(page)).toBeVisible();
        await expect(h1(page)).not.toHaveText(/This page is/);
      }
    });
}
