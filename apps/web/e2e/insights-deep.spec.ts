import { expect, test, type Page } from "@playwright/test";

/**
 * Insights, the deep pages (LEDGER 24dc), desktop and phone: the
 * import dry run with skipped lines, the five analysis pages and their
 * explain drawers, saved views, schedules, alert rules and the inbox,
 * seat permissions, privacy, the IT turn-away and Hide amounts. Demo
 * source only; nothing leaves the browser.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

async function demoBoth(page: Page): Promise<void> {
  await go(page, "#/insights/import");
  await expect(h1(page)).toHaveText("Add data by file");
  await page.getByRole("button", { name: "Use demo data for Website" })
    .click();
  await page.getByRole("button", { name: /^Use demo data for Social/ })
    .click();
}

async function explain(page: Page): Promise<void> {
  await page.getByRole("button", { name: /worked out/ }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

const TITLES: readonly [string, string][] = [
  ["acquisition", "Where visitors come from"],
  ["campaigns", "Campaigns"],
  ["funnel", "Hiring funnel"],
  ["content", "Pages and posts"],
  ["compare", "Compare two periods"],
];

test("import, analysis pages, saved views", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await demoBoth(page);
  await expect(page.getByText(/Demo data is on for Social/).first())
    .toBeVisible();

  // A file with one bad line and one good line, skipping the rest.
  const csv = "date,source,page,visits,unique_visitors\n" +
    "2026-11-02,search,/careers,5,9\n" +
    "2026-11-03,search,/careers,5,3\n";
  await page.getByLabel("Or paste the CSV text").fill(csv);
  await page.getByLabel("Company account that owns these figures")
    .fill("careers-site");
  await page.getByLabel(/Import the good rows and skip the rest/).check();
  await page.getByRole("button", { name: /Check the file/ }).click();
  await expect(page.getByText(/Dry run: 1 rows are fine and 1 would be/))
    .toBeVisible();
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download rejection report" })
    .first().click();
  expect((await dl).suggestedFilename()).toMatch(/rejections\.csv$/);

  // A personal account is still refused.
  await page.getByLabel("A person's private account or personal profile")
    .check();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await page.getByLabel(/A company-owned account/).check();
  await page.getByRole("button", { name: /Check the file/ }).click();
  await expect(page.getByText(/Dry run: 1 rows are fine and 1 would be/))
    .toBeVisible();
  await page.getByRole("button", { name: "Import 1 rows" }).click();
  await expect(page.getByText(/Imported 1 rows from careers-site; 1 rows/)
    .first()).toBeVisible();
  await expect(page.getByRole("button",
    { name: "Download rejection report" })).toBeVisible();

  // Back to the demo figures for the analysis pages.
  await page.getByRole("button", { name: "Use demo data for Website" })
    .click();
  for (const [tab, title] of TITLES) {
    await go(page, `#/insights/analysis/${tab}`);
    await expect(h1(page)).toHaveText(title);
    if (tab === "acquisition") await explain(page);
    if (tab === "compare") {
      await expect(page.getByRole("button", { name: /worked out/ })
        .filter({ hasText: /^[+\-−]\d/ }).first()).toBeVisible();
    }
  }

  // Save a view, find it, open it, take its PDF, rename, delete.
  await go(page, "#/insights/analysis/campaigns");
  await expect(h1(page)).toHaveText("Campaigns");
  await page.getByLabel("Name this view").fill("Deep campaigns");
  await page.getByRole("button", { name: "Save this view" }).click();
  await expect(page.getByText("Saved the view Deep campaigns.").first())
    .toBeVisible();
  await go(page, "#/insights/saved");
  await expect(h1(page)).toHaveText("Saved views");
  const row = page.getByRole("row", { name: /Deep campaigns/ });
  await expect(row).toBeVisible();
  await row.getByRole("link", { name: "Open" }).click();
  await expect(h1(page)).toHaveText("Campaigns");
  await go(page, "#/insights/saved");
  const pdf = page.waitForEvent("download");
  await row.getByRole("button", { name: "Download PDF" }).click();
  expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
  await row.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("New name").fill("Deep renamed");
  await page.getByRole("button", { name: "Save name" }).click();
  const renamed = page.getByRole("row", { name: /Deep renamed/ });
  await expect(renamed).toBeVisible();
  await renamed.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("row", { name: /Deep renamed/ }))
    .toHaveCount(0);
});

test("schedules, alert rules and the inbox", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await go(page, "#/insights/schedules");
  await expect(h1(page)).toHaveText("Scheduled imports");
  // The seeded Demo connection already holds the whole demo period, so
  // a run is refused; clearing the website data lets a run load it.
  await expect(page.getByRole("row", { name: /^Website/ }).first())
    .toContainText("Up to date");
  await go(page, "#/insights/import");
  await page.getByRole("button", { name: /^Clear .*Website.* data$/i })
    .click();
  await go(page, "#/insights/schedules");
  await page.getByRole("button", { name: "Run now: Website" }).click();
  await expect(page.getByText(/Loaded the Website demo source through/)
    .first()).toBeVisible();
  const hist = page.getByRole("region", { name: "Runs and changes" });
  await expect(hist.getByRole("row", { name: /Run .*through/ }).first())
    .toBeVisible();
  const site = page.getByRole("row", { name: /^Website/ }).first();
  await expect(site).toContainText("2026");

  await demoBoth(page);
  await go(page, "#/insights/alerts");
  await expect(h1(page)).toHaveText("Alert rules");
  await page.getByRole("button", { name: "Add example rules" }).click();
  // Two of the three examples are already the seeded rules, so only
  // the missing one is added.
  await expect(page.getByText(/^\d example rules added/).first())
    .toBeVisible();
  const now = page.getByRole("region", { name: "Rule" });
  const crossed = page.getByRole("button", { name: /worked out/ });
  const none = page.getByText(/No rule is crossing in the last complete/);
  if (await none.count() === 0) {
    await expect(now.first()).toBeVisible();
    await crossed.first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /^Notifications/ }).first()
      .click();
    const sheet = page.getByRole("dialog", { name: "Notifications" });
    await expect(sheet.getByText(/Alert crossed: /).first())
      .toBeVisible();
    await page.keyboard.press("Escape");
  } else {
    await expect(none).toBeVisible();
    await expect(page.getByRole("heading", { name: "Crossing now" }))
      .toBeVisible();
  }
});

test("seats, privacy, IT turned away, hide amounts", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await demoBoth(page);

  // The General manager grants the Manager seat the website only.
  await asRole(page, /^General manager/);
  await go(page, "#/insights/access");
  await expect(h1(page)).toHaveText("Seat permissions");
  const grant = page.getByLabel("Manager: Website", { exact: true });
  await expect(grant).not.toBeChecked();
  await grant.check();
  await expect(grant).toBeChecked();
  await asRole(page, /Team manager/);
  await go(page, "#/insights/website");
  await expect(h1(page)).toHaveText("Website insights");
  await go(page, "#/insights/social");
  await expect(page.getByText(/This page is (outside your view|for )/)
    .first()).toBeVisible();
  await asRole(page, /^General manager/);
  await go(page, "#/insights/access");
  await page.getByRole("button", { name: "Reset Manager to defaults" })
    .click();
  await expect(page.getByLabel("Manager: Website", { exact: true }))
    .not.toBeChecked();

  // HR reads the privacy page.
  await asRole(page, /^HR/);
  await go(page, "#/insights/privacy");
  await expect(h1(page)).toHaveText("Privacy and data");
  await expect(page.getByText("Demo source").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear website data" }))
    .toBeEnabled();
  await expect(page.getByRole("button",
    { name: "Clear social media data" })).toBeEnabled();

  // Hide amounts masks the social spend.
  await go(page, "#/insights/analysis/campaigns");
  await expect(h1(page)).toHaveText("Campaigns");
  const toggle = page.getByRole("button", { name: /Hide amounts/ });
  // On a phone the switch is in the display menu, not the top bar.
  if (info.project.name === "desktop") {
    await expect(page.getByText(/Boosted spend/).first()).toBeVisible();
    await expect(page.locator("main")).toContainText(/AED\s*[\d,]+/);
    await toggle.click();
    await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
    await page.getByRole("button", { name: /Show amounts/ }).click();
  }

  // The IT manager is turned away from the funnel and the alerts.
  await asRole(page, /^IT manager/);
  for (const hash of ["#/insights/analysis/funnel", "#/insights/alerts"]) {
    await go(page, hash);
    await expect(page.getByText(/This page is (outside your view|for )/)
      .first()).toBeVisible();
  }
});

test("the hubs: connect, dashboards, disconnect, outside",
  async ({ page }, info) => {
    test.setTimeout(120_000);
    await page.goto("/#/insights/social");
    await expect(h1(page)).toHaveText("Social media insights");
    const cards = page.getByRole("list", { name: "Platforms" })
      .getByRole("listitem");
    await expect(cards).toHaveCount(7);
    // Opens filled: four connected, TikTok, Snapchat and YouTube not.
    await expect(page.getByText("Not connected")).toHaveCount(3);
    await expect(page.getByRole("link", { name: /^Open dashboard/ }))
      .toHaveCount(4);
    await expect(page.getByRole("link", { name: /^Connect your account/ }))
      .toHaveCount(3);
    await expect(page.getByText("Most active platform").first())
      .toBeVisible();

    // Connect TikTok and Snapchat through the consent screen.
    for (const name of ["TikTok", "Snapchat"]) {
      await go(page, "#/insights/social");
      await page.getByRole("link",
        { name: `Connect your account: ${name}` }).click();
      await expect(h1(page)).toHaveText(`Connect ${name}`);
      await expect(page.getByText("What we read")).toBeVisible();
      await expect(page.getByText("What we never read")).toBeVisible();
      await expect(page.getByText("Demo connection").first())
        .toBeVisible();
      await page.getByRole("button", { name: "Connect", exact: true })
        .click();
      await expect(h1(page)).toHaveText(name);
    }

    // Back on the hub: the main dashboard.
    await go(page, "#/insights/social");
    await expect(page.getByRole("link", { name: /^Open dashboard/ }))
      .toHaveCount(6);
    await expect(page.getByText("Most active platform").first())
      .toBeVisible();
    await expect(page.getByText("Most engaged platform").first())
      .toBeVisible();
    await expect(page.getByRole("region", { name: "Engagements by kind" })
      .first()).toBeVisible();
    await expect(page.getByText("Best-performing post").first())
      .toBeVisible();
    await expect(page.getByText("Best time to post").first())
      .toBeVisible();
    const reads = page.getByRole("region", { name: "In plain words" });
    await expect(reads.first()).toBeVisible();
    await reads.first().getByRole("button", { name: /worked out/ })
      .first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await explain(page);

    // Hide amounts masks the spend where it shows (desktop only).
    if (info.project.name === "desktop") {
      const main = page.locator("main");
      if (/AED\s*\d/.test(await main.innerText())) {
        await page.getByRole("button", { name: /Hide amounts/ }).click();
        await expect(main).not.toContainText(/AED\s*\d/);
        await page.getByRole("button", { name: /Show amounts/ }).click();
      }
    }

    // Disconnect Instagram, with its confirm.
    await cards.filter({ hasText: "Instagram" })
      .getByRole("button", { name: "Disconnect" }).click();
    await page.getByRole("button", { name: "Confirm disconnect" })
      .click();
    await expect(page.getByRole("link",
      { name: "Connect your account: Instagram" })).toBeVisible();

    // The website module opens filled, with its Demo connection.
    await go(page, "#/insights/website");
    await expect(h1(page)).toHaveText("Website insights");
    await expect(page.getByText(/Connected \(Demo connection/).first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: "Connect your website" }))
      .toHaveCount(0);
    for (const n of ["Where visits came from", "Top pages",
      "Applications", "In plain words"]) {
      await expect(page.getByRole("region", { name: n }).first())
        .toBeVisible();
    }
    await explain(page);

    // Disconnect it, then connect it again.
    await page.getByRole("button", { name: "Disconnect" }).click();
    await page.getByRole("button", { name: "Press again to disconnect" })
      .click();
    await expect(page.getByRole("link", { name: "Connect your website" }))
      .toHaveCount(1);
    await page.getByRole("link", { name: "Connect your website" })
      .click();
    await expect(h1(page)).toHaveText("Connect your website");
    await page.getByRole("button", { name: "Connect", exact: true })
      .click();
    await expect(h1(page)).toHaveText("Website insights");
    await expect(page.getByRole("region", { name: "Top pages" }).first())
      .toBeVisible();

    // The file link reaches the import page.
    await page.getByRole("link", { name: "Add data by file" }).first()
      .click();
    await expect(h1(page)).toHaveText("Add data by file");

    // Outside: the IT manager, and a Team manager without a grant.
    await asRole(page, /^IT manager/);
    await go(page, "#/insights/social");
    await expect(page.getByText(/This page is (outside your view|for )/)
      .first()).toBeVisible();
    await asRole(page, /Team manager/);
    await go(page, "#/insights/social");
    await expect(page.getByText(/This page is (outside your view|for )/)
      .first()).toBeVisible();
  });
