import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** bb6: Documents expiring, Government letters and Waiting on HR. */
const clean = async (page: Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};
const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
const fits = async (page: Page) => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth -
    document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("hr-starts-a-renewal-from-the-one-feed", async ({ page }) => {
  await page.goto("/#/people/papers/expiring");
  await h1(page, "Documents expiring");
  await expect(page.getByLabel("Counts")).toContainText("Expired");
  await clean(page);
  await fits(page);
  await page.getByRole("button", { name: "Start renewal" }).first().click();
  await expect(page.getByText(/Renewal started\./).first()).toBeVisible();
  await page.getByRole("button", { name: /^Labour cards/ }).click();
  await expect(page.getByRole("button", { name: /^Labour cards/ }))
    .toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Nimal Perera/).first()).toBeVisible();
});

test("hr-replies-to-a-government-letter", async ({ page }) => {
  await page.goto("/#/people/papers/gov-letters");
  await h1(page, "Government letters");
  await expect(page.getByText(/Overdue by/).first()).toBeVisible();
  await clean(page);
  await fits(page);
  await page.goto("/#/people/papers/gov-letters/gl-001");
  await h1(page, /routine inspection/);
  await page.getByRole("tab", { name: "Reply" }).click();
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  await page.getByRole("button", { name: "Save the draft" }).click();
  await expect(page.locator("article[aria-label=Letter]")).toBeVisible();
  await page.getByRole("tab", { name: "Comments" }).click();
  await page.getByLabel("Add a comment").fill("Sent the contracts.");
  await page.getByRole("button", { name: "Add comment" }).click();
  await expect(page.getByText("Sent the contracts.", { exact: true }))
    .toBeVisible();
  await clean(page);
});

test("waiting-on-hr-is-one-list", async ({ page }) => {
  await page.goto("/#/people/papers/waiting");
  await h1(page, "Waiting on HR");
  await expect(page.getByText("Overdue").first()).toBeVisible();
  await clean(page);
  await fits(page);
});

test("employee-sees-own-papers-gm-one-line", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu: laptop only");
  await page.goto("/");
  await asRole(page, "Employee");
  await page.goto("/#/people/papers/expiring");
  await h1(page, "My papers");
  await page.getByRole("button", { name: "Upload renewal" }).first()
    .click();
  await expect(page.getByText(/renewed-.*\.pdf/).first()).toBeVisible();
  await clean(page);
  await page.goto("/#/people/papers/gov-letters");
  // The wall now says who the page is for, and how to ask for access.
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText(/^This page is for /);
  await expect(page.getByText("Your sign-in does not include it."))
    .toBeVisible();
  await page.goto("/");
  await asRole(page, "General manager");
  await page.goto("/#/people/papers/expiring");
  await expect(page.getByText("HR is handling:")).toBeVisible();
});
