import { expect, test, type Page } from "@playwright/test";

/**
 * Bank feeds (LEDGER 24dj). The Demo feed is labelled and contacts no
 * one; reading it delivers the statement lines into the bank
 * reconciliation, which matches as it always did; a second read adds
 * nothing twice; a live feed with no connection refuses; the status page
 * explains each figure; IT is outside.
 */
const FEED = "/#/ledger/feed";
const RECON = "/#/pay-run/recon";

const card = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });

test("the status page says what is on and what is not", async ({ page }) => {
  await page.goto(FEED);
  await expect(page.getByRole("heading", { level: 1, name: "Bank feeds" }))
    .toBeVisible();
  const demo = card(page, "Demo feed");
  await expect(demo.getByText(/Nothing real is contacted/)).toBeVisible();
  await expect(demo).toContainText("Zarqan Demo Bank");
  // September's read is there from the start (G10 seed): 31 lines.
  await expect(demo).not.toContainText("Not read yet");
  await expect(demo).toContainText(/Last read\s*30 Sep/);
  await expect(demo).toContainText(/Lines received\s*31(?!\d)/);
  const live = card(page, "Live bank feed");
  await expect(live.getByText("Not connected", { exact: true }))
    .toBeVisible();
  await expect(page.getByText("Nothing has been read yet.")).toHaveCount(0);
  await expect(page.getByRole("cell", { name: "Read", exact: true }))
    .toHaveCount(1);
});

test("reading the feed fills the reconciliation, once", async ({ page }) => {
  await page.goto(RECON);
  await page.getByRole("button", { name: "Read the feed" }).click();
  await expect(page.getByText("6 exceptions").first()).toBeVisible();
  await expect(page.getByText(/lines matched/)).toBeVisible();
  await expect(page.getByText("Demo feed").first()).toBeVisible();
  // Same figures as loading the file: the same six exceptions to fix.
  await page.getByRole("link", { name: "Bank feeds" }).first().click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Bank feeds" })).toBeVisible();
  const demo = card(page, "Demo feed");
  // September's 31 lines, then October's 37.
  await expect(demo).toContainText(/Lines received\s*68(?!\d)/);
  await expect(demo).toContainText(/Duplicates skipped\s*1(?!\d)/);
  await expect(demo).toContainText(/Errors\s*0/);
  await expect(page.getByRole("cell", { name: "Read", exact: true }))
    .toHaveCount(2);

  // A second read adds nothing: every line it brings is skipped.
  await demo.getByRole("button", { name: "Read the feed" }).click();
  await expect(page.getByRole("cell", { name: "Read", exact: true }))
    .toHaveCount(3);
  await expect(demo).not.toContainText(/Lines received\s*68(?!\d)/);
  await expect(demo).not.toContainText(/Duplicates skipped\s*1(?!\d)/);
  await page.goto(RECON);
  await expect(page.getByText("6 exceptions").first()).toBeVisible();
});

test("a figure explains itself, and the live feed refuses", async ({
  page }) => {
  await page.goto(FEED);
  const demo = card(page, "Demo feed");
  await demo.getByRole("button", { name: "Read the feed" }).click();
  await expect(demo).toContainText(/Lines received\s*68(?!\d)/);
  await demo.getByRole("button", { name:
    /Explain: Duplicates skipped, Demo feed/ }).click();
  const drawer = page.getByRole("dialog", { name: /Duplicates skipped/ });
  await expect(drawer.getByText(/bank's own reference was already held/))
    .toBeVisible();
  await expect(drawer.getByText(/Read 1:/)).toBeVisible();
  await drawer.getByRole("button", { name: /Close/ }).click();
  await expect(drawer).toBeHidden();

  const live = card(page, "Live bank feed");
  await live.getByRole("button", { name: "Try the live feed" }).click();
  await expect(live).toContainText(/Errors\s*1/);
  await expect(page.getByRole("cell", { name: "Not connected" }).first())
    .toBeVisible();
});

test("the IT manager is outside the view", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /^IT manager/ }).click();
  await page.evaluate(() => { location.hash = "#/ledger/feed"; });
  await expect(page.getByRole("heading", { level: 1, name: "Bank feeds" }))
    .toHaveCount(0);
  await expect(page.getByRole("button", { name: "Read the feed" }))
    .toHaveCount(0);
});
