import { expect, test, type Page } from "@playwright/test";

/**
 * Website and social media insights (LEDGER 24dc), one walk, desktop
 * and phone. HR uses the demo source, opens the explain drawer, checks a
 * CSV with a problem (dry run), is refused a personal account, imports a
 * clean file and reads the log; the IT manager is turned away. Company
 * accounts only; nothing leaves the browser. A fresh session opens
 * filled (the Demo setup): connections, schedules, views, alert rules.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** Every date in a page's "Source:" line is on or before the demo day. */
async function sourceDatesOk(page: Page): Promise<void> {
  const line = page.locator("main").getByText(/^Source: /).first();
  if (await line.count() === 0) return;
  const dates = (await line.innerText()).match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  for (const d of dates) expect(d <= "2026-10-27").toBe(true);
}

test("opens filled, dry run, personal account refused, import, IT out",
  async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/#/insights/social");
    await expect(h1(page)).toHaveText("Social media insights");
    await expect(page.getByText("Most active platform").first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: /^Open dashboard/ }))
      .toHaveCount(4);
    await expect(page.getByRole("link", { name: /^Connect your account/ }))
      .toHaveCount(3);

    await go(page, "#/insights/website");
    await expect(h1(page)).toHaveText("Website insights");
    await expect(page.getByText(/Connected \(Demo connection/).first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: "Connect your website" }))
      .toHaveCount(0);
    await expect(page.getByText(/Demo data: fictional figures/).first())
      .toBeVisible();
    await expect(page.getByText("No data yet")).toHaveCount(0);

    for (const tab of ["funnel", "campaigns", "content", "compare"]) {
      await go(page, `#/insights/analysis/${tab}`);
      await expect(page.getByText("No data yet")).toHaveCount(0);
      // Counts read compactly (1.2K) so none looks like an amount; money
      // keeps its grouped form (3,750.00).
      await expect(page.locator("main")).toContainText(/\d(\.\d)?K|\d,\d{3}/);
    }
    await go(page, "#/insights/analysis/funnel");
    await expect(page.getByRole("row", { name: /^Reach \d/ }))
      .toBeVisible();

    await go(page, "#/insights/saved");
    for (const n of ["Website, last four weeks", "Where visitors come from",
      "Social, last four weeks against the four before"]) {
      await expect(page.getByRole("row", { name: new RegExp(n) }))
        .toBeVisible();
    }
    await go(page, "#/insights/alerts");
    await expect(page.getByRole("row",
      { name: /Website visits fall by 20 percent/ })).toBeVisible();
    await expect(page.getByRole("row",
      { name: /Social engagement rate below 1 percent/ })).toBeVisible();
    await go(page, "#/insights/schedules");
    await expect(page.getByRole("combobox")).toHaveCount(2);
    for (const sel of await page.getByRole("combobox").all()) {
      await expect(sel).toHaveValue("weekly");
    }
    await expect(page.getByRole("button", { name: /^Run now/ }))
      .toHaveCount(2);
    await go(page, "#/insights/privacy");
    await expect(page.getByText(/^Instagram: Demo connection/))
      .toBeVisible();
    await go(page, "#/insights/import");
    await expect(h1(page)).toHaveText("Add data by file");
    await expect(page.getByRole("row", { name: /Demo setup/ }).first())
      .toBeVisible();

    // No page shows a date after the demo day in its source line.
    for (const h of ["social", "website", "social/instagram",
      "analysis/acquisition", "analysis/campaigns", "analysis/funnel",
      "analysis/content", "analysis/compare"]) {
      await go(page, `#/insights/${h}`);
      await expect(h1(page)).toBeVisible();
      await sourceDatesOk(page);
    }

    await go(page, "#/insights/import");
    await page.getByRole("button", { name: "Use demo data for Website" })
      .click();
    await go(page, "#/insights/website");
    await expect(page.getByText(/Demo data: fictional figures/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /worked out/ }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Download report" })
      .first()).toBeVisible();

    // A file with a problem: the dry run finds it, nothing is imported.
    await go(page, "#/insights/import");
    await page.getByLabel("Or paste the CSV text").fill(
      "date,source,page,visits,unique_visitors\n" +
      "2026-11-02,search,/careers,5,9\n");
    await page.getByRole("button", { name: /Check the file/ }).click();
    await expect(page.getByText(/Dry run: 1 problems/)).toBeVisible();
    await expect(page.getByRole("button", { name: /^Import \d+ rows/ }))
      .toBeDisabled();

    // A personal account is refused.
    await page.getByLabel("A person's private account or personal profile")
      .check();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await page.getByLabel(/A company-owned account/).check();

    // A clean file imports, and the log says so.
    await page.getByLabel("Company account that owns these figures")
      .fill("careers-site");
    await page.getByLabel("Or paste the CSV text").fill(
      "date,source,page,visits,unique_visitors\n" +
      "2026-11-02,search,/careers,5,3\n");
    await page.getByRole("button", { name: /Check the file/ }).click();
    await expect(page.getByText(/Dry run: 1 rows are fine/)).toBeVisible();
    await page.getByRole("button", { name: "Import 1 rows" }).click();
    await expect(page.getByText(/Imported 1 rows from careers-site/)
      .first()).toBeVisible();

    // The IT manager is turned away.
    await asRole(page, /^IT manager/);
    await go(page, "#/insights/website");
    await expect(h1(page)).not.toHaveText("Website insights");
  });
