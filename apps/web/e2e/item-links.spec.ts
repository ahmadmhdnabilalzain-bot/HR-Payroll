import { expect, test, type Page } from "@playwright/test";

/**
 * Owner's verdict, points 18 and 20: nothing on a role's Home, its
 * dashboards, the bell or the notices is a dead row. Every row and
 * tile is a link or holds a button (most open the item page). The
 * exceptions are listed here, each with its reason.
 */
const EXCEPT = [
  // Navigation and structure, not rows about a thing.
  "nav li", "[aria-label='Breadcrumb'] li",
  // Timelines and step trackers describe progress; the card is a link.
  "[class*='timeline'] li", "[class*='step'] li", "[class*='Step'] li",
  "[class*='rail'] li", "[class*='track'] li",
  // Charts, legends and figure make-ups (each figure has its working).
  "[class*='legend'] li", "[class*='chart'] li", "[class*='Chart'] li",
  "[class*='bars'] li", "[class*='Bars'] li", "[class*='summary'] li",
  "[class*='Summary'] li", "[class*='facts'] li",
  // Decorative dots on Home's cards (the card is the link) and the
  // net-pay chart's month points (the chart opens its report).
  "[class*='dots'] li", "[class*='points'] li",
  // A list's column header row (hidden from assistive tech).
  "li[aria-hidden='true']",
  // A chart's colour key (nationality split): the chart's own key.
  "[class*='splitKey'] li",
  // The "nothing to fix" line and empty states.
  "[data-key='none']",
];

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Viewing as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
  await page.getByRole("heading", { level: 1 }).first().waitFor();
}

/** Visible rows in `root` with no link and no button inside. */
async function deadRows(page: Page, root: string): Promise<string[]> {
  return page.evaluate(([root, except]) => {
    const scope = document.querySelector(root as string);
    if (scope === null) return [];
    const skip = (except as string[]).join(",");
    return [...scope.querySelectorAll("li, [data-tile]")]
      .filter((el) => (el as HTMLElement).offsetParent !== null)
      .filter((el) => !el.closest(skip) && !el.matches(skip))
      .filter((el) => el.querySelector("a[href], button") === null &&
        el.closest("a[href], button") === null)
      .filter((el) => el.querySelector("li") === null)
      // A detail line inside a card whose head is the link.
      .filter((el) => el.parentElement?.closest("li")
        ?.querySelector(":scope > a[href]") == null)
      .map((el) => (el.textContent ?? "").trim().slice(0, 60));
  }, [root, EXCEPT]);
}

const ROLES = ["HR manager", "General manager", "Team manager", "Employee",
  "IT manager"];

for (const role of ROLES) {
  test(`every row on ${role} Home is a link or a button`, async ({ page }) => {
    await page.goto("/");
    await asRole(page, role);
    await page.waitForTimeout(1200);
    expect(await deadRows(page, "main")).toEqual([]);
  });
}

test("the GM's dashboard lists every error as a link to its item",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, "General manager");
    await page.goto("/#/reports/dashboard-exec");
    const box = page.getByRole("region", { name: "Before sign-off" });
    await expect(box.getByText(/HR is fixing: \d+/)).toBeVisible();
    const first = box.getByRole("link", { name: "Bank details missing" });
    await first.click();
    await expect(page).toHaveURL(/#\/item\/pay-issue\/bank%3Aemp-023/);
    await expect(page.getByRole("heading", { name: "Why this happened" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Nudge HR" }).click();
    await page.getByRole("button", { name: "Nudge HR" }).last().click();
    // On a phone the History is a segment under the summary.
    const seg = page.getByRole("button", { name: "History", exact: true });
    if (await seg.isVisible()) await seg.click();
    await expect(page.getByRole("heading", { name: "History" }))
      .toBeVisible();
    await expect(page.getByText(/^Nudged Fatima/).first()).toBeVisible();
  });

test("every notification opens its item page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  const bell = page.getByRole("button", { name: /Notifications/ });
  test.skip(!(await bell.isVisible()), "the bell is in the menu on phones");
  await bell.click();
  const dialog = page.getByRole("dialog");
  const links = dialog.locator("li a[href]");
  const n = await links.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    expect(await links.nth(i).getAttribute("href")).toMatch(/^#\/item\//);
  }
  expect(await deadRows(page, "[role='dialog']")).toEqual([]);
});

const PAGES: [string, string[]][] = [
  ["HR manager", ["/#/reports/dashboard-hr", "/#/home/notices",
    "/#/home/tasks"]],
  ["General manager", ["/#/reports/dashboard-exec",
    "/#/reports/owner-brief", "/#/home/notices"]],
];

for (const [role, pages] of PAGES) {
  test(`every row on ${role}'s dashboards and notices is a link`,
    async ({ page }) => {
      await page.goto("/");
      await asRole(page, role);
      for (const p of pages) {
        await page.goto(p);
        await page.getByRole("heading", { level: 1 }).first().waitFor();
        await page.waitForTimeout(800);
        expect(await deadRows(page, "main"), p).toEqual([]);
      }
    });
}
