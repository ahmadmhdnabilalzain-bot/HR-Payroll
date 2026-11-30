import { expect, test, type Page } from "@playwright/test";

/**
 * Group view (LEDGER 24cv, 24cx), the A area: the Setup switch, the
 * top bar entity switcher, All entities with its Explain drawer, and
 * the profile. Off by default: no switcher, the off page. HR switches
 * it on; the switcher changes the page; the General manager sees the
 * consolidated totals; Hide amounts masks them; the IT manager is
 * turned away. Desktop and phone.
 */
async function asRole(page: Page, name: string | RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const switcher = (page: Page) => page.getByTestId("entity-switcher");

async function pick(page: Page, name: string | RegExp): Promise<void> {
  await switcher(page).getByRole("button", { name: /Change entity/ })
    .click();
  await page.getByRole("menuitemradio", { name }).click();
}

test("off by default, switched on by HR, switcher and All entities",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/");
    await asRole(page, /^HR manager/);

    // Off: no switcher on Home, and the group page says so.
    await expect(switcher(page)).toHaveCount(0);
    await go(page, "#/entities");
    await expect(h1(page)).toHaveText("Group view is off");
    await page.getByRole("link", { name: "Open the Group view switch" })
      .click();
    await expect(h1(page)).toHaveText("Group view");
    await expect(page.getByRole("status").first())
      .toHaveText("Group view is off");

    // HR switches it on; the pages are listed with links.
    const sw = page.getByTestId("group-view-switch");
    await expect(sw).toHaveText("Switch on Group view");
    expect((await sw.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await sw.click();
    await expect(page.getByRole("status").first())
      .toHaveText("Group view is on");
    for (const n of ["Entity profile", "Exchange rates", "Group pay",
      "Entity ledger", "Moves between entities", "Intercompany recharges",
      "All entities"]) {
      await expect(page.getByRole("navigation", { name: "What Group view " +
        "adds" }).getByRole("link", { name: n })).toBeVisible();
    }

    // The switcher is in the bar and fits the screen.
    await go(page, "#/entities");
    await expect(switcher(page)).toBeVisible();
    const box = (await switcher(page).boundingBox())!;
    const width = page.viewportSize()!.width;
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    await expect(h1(page)).toHaveText("All entities");
    await pick(page, /Zarqan Gulf Services/);
    await expect(page.getByRole("article")).toContainText("Gulf Services");
    await expect(page.getByRole("article")).toContainText("SAR");
    await pick(page, /Zarqan Demo Bank/);
    await expect(page.getByRole("article")).toContainText("Demo Bank");
  });

test("General manager: totals, Explain drawer, Hide amounts, IT turned "
  + "away", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await asRole(page, /^HR manager/);
  await go(page, "#/entities/setup");
  await page.getByTestId("group-view-switch").click();

  await asRole(page, /^General manager/);
  await go(page, "#/entities");
  await pick(page, "All entities");
  const table = page.getByRole("table").first();
  await expect(table).toContainText("Total");
  // The bank's gross is the pay run's own figure.
  await expect(table).toContainText("938,680.94");
  await expect(table).toContainText("Source:");

  await page.getByRole("button", { name: /Explain: Total month cost/ })
    .click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("The total is the sum of the rows");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Explain: Month cost, AED Zarqan Gu/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Where the rate " +
    "came from");
  await page.keyboard.press("Escape");

  if (page.viewportSize()!.width < 761) {
    // On a phone the switch is in the person menu.
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ })
      .click();
    await page.keyboard.press("Escape");
  } else {
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
  }
  await expect(table).not.toContainText("938,680.94");
  await expect(table).toContainText("•");

  await asRole(page, /^IT manager/);
  await go(page, "#/entities");
  await expect(h1(page)).toHaveText("Your seat does not open the group " +
    "screens.");
  await expect(switcher(page)).toHaveCount(0);
});

test("profile: save the calendar and letterhead", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await asRole(page, /^HR manager/);
  await go(page, "#/entities/setup");
  await page.getByTestId("group-view-switch").click();
  await go(page, "#/entities/profile/e-india");
  await expect(h1(page)).toHaveText("Entity profile");
  await expect(page.getByText("Fixed once a journal is posted."))
    .toBeVisible();
  await page.getByLabel("Pay day").fill("29");
  await expect(page.getByRole("alert")).toContainText("1 to 28");
  await page.getByLabel("Pay day").fill("25");
  await page.getByLabel("Line 2 (English)").fill("Pune new centre");
  await expect(page.getByTestId("letterhead-en"))
    .toContainText("Pune new centre");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(page.getByText("Nothing is made or sent")).toBeVisible();
  await go(page, "#/entities/profile/e-gulf");
  await go(page, "#/entities/profile/e-india");
  await expect(page.getByLabel("Pay day")).toHaveValue("25");
});
