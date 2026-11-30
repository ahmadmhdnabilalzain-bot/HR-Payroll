import { expect, test, type Page } from "@playwright/test";

/**
 * Company news, intranet pages and the directory (COM-012), one walk:
 * HR drafts and publishes a news item and a page (two versions, then a
 * restore); an employee reads the news (the count rises, the names do
 * not show); HR sees who read it; the employee hides their phone; the IT
 * manager reads the directory and no receipt. Run one worker:
 *   pnpm e2e:shard intranet
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

test("intranet: news, pages with versions, directory", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  test.setTimeout(240000);
  await page.goto("/");

  // HR writes a draft; nobody else sees it.
  await go(page, "#/intranet/manage/new");
  await page.getByLabel("Title").fill("Fire drill on Thursday");
  await page.getByLabel("Text").fill("<b>Assemble</b> at the gate. " +
    "See [the plan](https://example.org/plan).");
  await expect(page.getByTestId("net-preview")).toContainText(
    "<b>Assemble</b>");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page).toHaveURL(/#\/intranet\/manage\/news-1$/);
  await go(page, "#/intranet");
  await expect(page.getByTestId("net-news-none")).toBeVisible();

  // Publish it.
  await go(page, "#/intranet/manage/news-1");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("News item published.").first())
    .toBeVisible();

  // An employee reads it; the read count rises.
  await asRole(page, /^Employee/);
  await go(page, "#/intranet");
  await page.getByRole("link", { name: "Fire drill on Thursday" }).click();
  await expect(page.getByTestId("net-body")).toContainText(
    "<b>Assemble</b> at the gate.");
  await expect(page.getByTestId("net-body").locator("b")).toHaveCount(0);
  await expect(page.getByTestId("net-receipt")).toContainText("Read by 1");
  await expect(page.getByTestId("net-readers")).toHaveCount(0);

  // The employee hides their phone.
  await go(page, "#/intranet/me");
  await page.getByRole("checkbox", { name: "Hide my phone from the " +
    "directory" }).check();
  await expect(page.getByTestId("net-phone-state")).toContainText(
    "hidden");

  // HR sees who read it, writes a page and restores a version.
  await asRole(page, /^HR manager/);
  await go(page, "#/intranet/news/news-1");
  await expect(page.getByTestId("net-readers")).toBeVisible();
  await go(page, "#/intranet/pages/new");
  await page.getByLabel("Title").fill("Dress code");
  await page.getByLabel("Menu").fill("Handbook");
  await page.getByLabel("Text").fill("Smart casual.");
  await page.getByRole("button", { name: "Create the page" }).click();
  await expect(page).toHaveURL(/#\/intranet\/pages\/page-2$/);
  await go(page, "#/intranet/pages/page-2/edit");
  await page.getByLabel("Text").fill("Business dress on Mondays.");
  await page.getByRole("button", { name: "Save as a new version" })
    .click();
  await expect(page.getByTestId("net-page-body")).toContainText(
    "Business dress");
  await go(page, "#/intranet/pages/page-2/history");
  await expect(page.getByTestId("net-versions").locator("li"))
    .toHaveCount(2);
  await page.getByRole("button", { name: "Restore version 1" }).click();
  await expect(page.getByTestId("net-versions").locator("li"))
    .toHaveCount(3);
  await go(page, "#/intranet/pages");
  await expect(page.getByTestId("net-menu")).toContainText("Dress code");

  // The IT manager reads the directory, no pay, no receipt.
  await asRole(page, /^IT manager/);
  await go(page, "#/intranet/directory");
  await expect(page.getByTestId("net-people")).toContainText(
    "Work e-mail");
  await expect(page.getByTestId("net-people")).not.toContainText(
    /AED|salary/i);
  await page.getByLabel("Search the directory").fill("zzzz-nobody");
  await expect(page.getByText("Nobody matches this search.")).toBeVisible();
  await go(page, "#/intranet/news/news-1");
  await expect(page.getByTestId("net-receipt")).toHaveCount(0);
});
