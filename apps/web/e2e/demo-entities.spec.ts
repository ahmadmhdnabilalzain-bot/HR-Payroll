import { expect, test, type Page } from "@playwright/test";

/**
 * The entities demo, one walk on a desktop: HR switches Group view on
 * and finds the group's entities and the seeded intercompany recharges
 * (entities/seed.ts) with both halves, each in its own ledger; the
 * General manager sees the same, the bank's gross unchanged; Hide
 * amounts masks the recharges; every link of the pages opens a page.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const posted = (page: Page) =>
  page.getByRole("list", { name: "Posted recharges" });
const card = (page: Page, id: string) =>
  posted(page).getByRole("listitem").filter({ hasText: id });

/** No blank page and no "does not exist": a heading and some words. */
async function notBlank(page: Page, where: string): Promise<void> {
  await expect(h1(page), where).toBeVisible();
  await expect(h1(page), where).not.toHaveText("This page does not exist");
  const text = (await page.locator("main").innerText()).trim();
  expect(text.length, where).toBeGreaterThan(40);
}

/** Every in-app link of the page leads to a page that is there. */
async function linksOpen(page: Page, from: string): Promise<void> {
  const hrefs = await page.locator("main a[href^='#/']").evaluateAll(
    (as) => [...new Set(as.map((a) => a.getAttribute("href") ?? ""))]);
  expect(hrefs.length, from).toBeGreaterThan(0);
  for (const h of hrefs) {
    await go(page, h);
    await notBlank(page, `${from} -> ${h}`);
  }
  await go(page, from);
}

/** The top bar's switcher on "All entities". */
async function pickAll(page: Page): Promise<void> {
  await page.getByTestId("entity-switcher")
    .getByRole("button", { name: /Change entity/ }).click();
  await page.getByRole("menuitemradio", { name: "All entities" }).click();
}

async function seeTheRecharges(page: Page): Promise<void> {
  await go(page, "#/entities/recharges");
  await expect(h1(page)).toHaveText("Intercompany recharges");
  await expect(posted(page).getByRole("listitem")).toHaveCount(2);
  const one = card(page, "IC-S001");
  await expect(one).toContainText("Shared HR and finance services");
  await expect(one).toContainText("Zarqan Demo Bank");
  await expect(one).toContainText("Zarqan Digital Services");
  await expect(one).toContainText("42,500.00");
  await expect(one.getByText(/^Journal in /)).toHaveCount(2);
  const two = card(page, "IC-S002");
  await expect(two).toContainText("Platform support for the Riyadh");
  await expect(two).toContainText("6,400.00");
  await expect(two).toContainText("23,504.00");
  await expect(two).toContainText(/SAR\s?24,0\d\d\.\d\d/);
  await expect(two.getByRole("link", { name: /Open the ledger of/ }))
    .toHaveCount(2);
}

test("entities demo: seeded group and intercompany example",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one walk, desktop size");
    test.setTimeout(300_000);
    await page.goto("/");
    await asRole(page, /^HR manager/);

    // Off by default; HR switches Group view on.
    await go(page, "#/entities");
    await expect(h1(page)).toHaveText("Group view is off");
    await page.getByRole("link", { name: "Open the Group view switch" })
      .click();
    const sw = page.getByTestId("group-view-switch");
    await sw.click();
    await expect(sw).toHaveAttribute("aria-pressed", "true");

    // All entities: the group's four entities.
    await go(page, "#/entities");
    await expect(h1(page)).toHaveText("All entities");
    await pickAll(page);
    const main = page.locator("main");
    for (const n of ["Zarqan Demo Bank", "Zarqan Digital Services",
      "Zarqan Gulf Services", "Zarqan Technology Services"]) {
      await expect(main).toContainText(n);
    }
    await notBlank(page, "#/entities");

    // A profile: fictional licence, cost centres.
    await go(page, "#/entities/profile/e-digital");
    await expect(h1(page)).toHaveText("Entity profile");
    await expect(main).toContainText("FZ-2000417");
    await expect(main).toContainText("Engineering");

    // The intercompany example, both halves.
    await seeTheRecharges(page);
    await linksOpen(page, "#/entities/recharges");

    // Each half sits in its own entity's ledger, linked to the other.
    await go(page, "#/entities/ledger/e-digital");
    await expect(h1(page)).toHaveText("Entity ledger");
    await expect(page.getByRole("article", { name: "IC-S001-e-digital" }))
      .toContainText("6900");
    await expect(page.getByRole("article", { name: "IC-S002-e-digital" }))
      .toContainText("1600");
    await expect(page.getByRole("link", { name: "Other half: " +
      "IC-S002-e-gulf" })).toBeVisible();
    await expect(page.getByText("Debits equal credits")).toBeVisible();
    await linksOpen(page, "#/entities/ledger/e-digital");
    await go(page, "#/entities/ledger/e-bank");
    await expect(page.getByRole("article", { name: "IC-S001-e-bank" }))
      .toContainText("4900");

    // Hide amounts masks the recharges.
    await go(page, "#/entities/recharges");
    await expect(card(page, "IC-S001")).toContainText("42,500.00");
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    await expect(main).not.toContainText("42,500.00");
    await expect(main).not.toContainText("23,504.00");
    await expect(card(page, "IC-S001")).toContainText("Shared HR");
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();

    // The General manager sees the same; the bank's gross is its own.
    await asRole(page, /^General manager/);
    await seeTheRecharges(page);
    await go(page, "#/entities");
    await expect(h1(page)).toHaveText("All entities");
    await pickAll(page);
    await expect(page.getByRole("table").first()).toContainText("938,680.94");
    await notBlank(page, "#/entities as GM");
  });
