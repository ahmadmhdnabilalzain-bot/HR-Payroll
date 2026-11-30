import { expect, test, type Page } from "@playwright/test";

/**
 * Insights audit: no screen is empty in the default demo (owner order).
 * Every #/insights route is opened as HR, as the General manager and as
 * the Team manager (first with no access, where the Outside page must
 * say something plain, then after the General manager grants the
 * Website and Social media rights). Each page must have its main
 * heading and at least one table row, card, list item or figure besides
 * it: never a blank main region, never a page whose only text is the
 * heading. Desktop and phone.
 */
const PLATFORMS = ["linkedin", "instagram", "facebook", "tiktok",
  "snapchat", "x", "youtube", "other"];

const ROUTES: readonly string[] = ["website", "website/detail",
  "website/connect", "social", "social/detail",
  ...PLATFORMS.map((p) => `social/${p}`), "social/connect/tiktok",
  "analysis/acquisition", "analysis/campaigns", "analysis/funnel",
  "analysis/content", "analysis/compare", "saved", "schedules", "alerts",
  "access", "privacy", "import"];

/** What a manager with the Website and Social media rights may not open. */
const NEEDS_MORE = new Set(["alerts", "access", "import"]);

const OUTSIDE = /This page is (outside your view|for )/;

async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** The main region without its menus and heading: words and parts. */
async function body(page: Page): Promise<{ text: number; parts: number }> {
  return page.evaluate(() => {
    const m = document.querySelector("main") ?? document.body;
    const c = m.cloneNode(true) as HTMLElement;
    c.querySelectorAll("nav, h1, [aria-hidden='true']")
      .forEach((n) => n.remove());
    return { text: c.innerText.replace(/\s+/g, " ").trim().length,
      parts: c.querySelectorAll("tbody tr, section, figure, article, li, "
        + "svg[role='img'], [role='img']").length };
  });
}

async function filled(page: Page, route: string, who: string)
  : Promise<void> {
  await go(page, `#/insights/${route}`);
  await expect(h1(page), `${who} ${route}`).toBeVisible();
  await expect(h1(page)).not.toHaveText(OUTSIDE);
  await expect.poll(async () => {
    const b = await body(page);
    return b.text > 60 && b.parts > 0;
  }, { message: `${who} ${route} has content besides its heading` })
    .toBe(true);
}

async function outside(page: Page, route: string, who: string)
  : Promise<void> {
  await go(page, `#/insights/${route}`);
  await expect(h1(page), `${who} ${route}`).toHaveText(OUTSIDE);
  // Plain and useful: why, what to do, and a way back (never blank).
  const main = page.locator("main");
  await expect(main.getByText(
    /Your sign-in does not include it|It is for someone else/).first())
    .toBeVisible();
  await expect(main.getByRole("link", { name: /Home|back/i }).first())
    .toBeVisible();
}

test("HR opens every Insights page filled", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  for (const r of ROUTES) await filled(page, r, "HR");
});

test("the Team manager with no access is told, plainly", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await asRole(page, /Team manager/);
  for (const r of ROUTES) await outside(page, r, "Manager");
});

test("the General manager, then the Manager once granted",
  async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto("/");
    await asRole(page, /^General manager/);
    for (const r of ROUTES) await filled(page, r, "GM");

    // The sections that used to read "nothing yet" now say something.
    await go(page, "#/insights/access");
    const log = page.getByRole("region", { name: "Changes" });
    await expect(log.getByRole("row").nth(1)).toContainText("Demo setup");
    await expect(log.getByText(/Reset the .* seat to its defaults/).first())
      .toBeVisible();
    await go(page, "#/insights/alerts");
    const earlier = page.locator("section[aria-label="
      + "'Crossed in earlier weeks']");
    await expect(earlier.getByRole("row").nth(1)).toBeVisible();
    const now = page.locator("section[aria-label='Crossing now']");
    await expect(now.getByText(/stayed inside every rule/)).toBeVisible();
    await go(page, "#/insights/saved");
    const mine = page.locator("section[aria-label='My views']");
    await expect(mine.getByText(/Every view here was set up for the demo/))
      .toBeVisible();
    await expect(mine.getByRole("link", { name: "Open the website figures" }))
      .toBeVisible();
    const shared = page.locator("section[aria-label='Shared with me']");
    await expect(shared.getByRole("row").nth(1)).toBeVisible();

    // Grant the Manager seat the Website and Social media rights.
    await go(page, "#/insights/access");
    await page.getByLabel("Manager: Website", { exact: true }).check();
    await page.getByLabel("Manager: Social media", { exact: true }).check();
    await expect(page.getByLabel("Manager: Social media", { exact: true }))
      .toBeChecked();

    await asRole(page, /Team manager/);
    for (const r of ROUTES) {
      if (NEEDS_MORE.has(r)) await outside(page, r, "Manager (granted)");
      else await filled(page, r, "Manager (granted)");
    }

    // Leave the demo as it was found.
    await asRole(page, /^General manager/);
    await go(page, "#/insights/access");
    await page.getByRole("button", { name: "Reset Manager to defaults" })
      .click();
  });
