import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Live job boards (Demo connectors): HR turns the feature on in Setup,
 * publishes one open position to one Demo connector, receives demo
 * applications into the pipeline, and opens the report by board. Every
 * board is simulated; nothing leaves the demo. Run on its own port:
 * E2E_BASE_URL=http://localhost:4319.
 */
const clean = async (page: Page) => {
  // A tab change fades the panel out and the next one in; axe reads a
  // half-faded panel as a colour-contrast failure. Let the motion finish.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

const PN = "Professional network (Demo connector)";

test("HR publishes one position to one demo board and reads the report",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/hire-extras");
    const row = page.locator('li[data-feature="boards"]');
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row.getByText("On", { exact: true })).toBeVisible();

    await go(page, "#/job-boards");
    await expect(h1(page)).toHaveText("Job boards (Demo connectors)");
    await expect(page.getByText(PN).first()).toBeVisible();
    await clean(page);

    await page.locator('a[href^="#/job-boards/"]:not([href$="/report"])')
      .first().click();
    await page.getByRole("checkbox", { name: PN }).check();
    await page.getByRole("button", { name: "Publish to the chosen boards" })
      .click();
    await expect(page.getByText("Published", { exact: true }).first())
      .toBeVisible();

    await page.getByRole("button", { name: "Receive demo applications" })
      .first().click();
    await expect(page.getByText(/Applications received: [1-9]/).first())
      .toBeVisible();
    await clean(page);

    await go(page, "#/job-boards/report");
    await expect(h1(page)).toHaveText("Report by board");
    await expect(page.getByRole("columnheader", {
      name: "Cost per application" })).toBeVisible();
    await clean(page);
  });
});
