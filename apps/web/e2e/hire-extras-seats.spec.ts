import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/* Hiring extras by seat, by URL. (a) With every switch off (the default)
 * each screen shows its own "not on" page, or the standard outside page
 * for a seat it is not for, and never its heading. (b) Verify orders,
 * switched on by HR, shows the outside page to every other seat. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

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

/* The seat is the signedIn key (security-review.spec.ts, internal-jobs
 * .spec.ts): set it, then reload so the app reads the new seat. */
type Seat = "hr" | "gm" | "manager" | "employee" | "it";
const SEATS: Seat[] = ["hr", "gm", "manager", "employee", "it"];

async function setSeat(page: Page, seat: Seat): Promise<void> {
  await page.evaluate((s) => localStorage.setItem("signedIn", s), seat);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

const notOn = (title: string) => `${title} is not on for your company`;
const FOR_HR = "This page is for HR";

/* Expected page title (h1) per URL and seat, with every switch off. Each
 * value follows from the route guard (nav/registry.ts mayOpen, which
 * checks a section's bare front against its own area's roles, see
 * HIRE_FRONTS) and then the screen's own gate. A seat the area's roles
 * leave out gets the refusal page, titled for the page's owner ("This
 * page is for HR"); a seat the roles allow gets its own "not on" page
 * while the switch is off. The tags route is only for HR, the General
 * manager and a manager; its screen answers "does not exist" while its
 * switch is off (recruiting/Recruiting.tsx). */
const OFF: [string, Record<Seat, string>][] = [
  ["#/hire-extras", { hr: "Hiring extras", gm: "Hiring extras",
    manager: FOR_HR, employee: FOR_HR, it: FOR_HR }],
  ["#/hire-stages", { hr: notOn("Custom hiring stages"),
    gm: notOn("Custom hiring stages"), manager: FOR_HR,
    employee: FOR_HR, it: FOR_HR }],
  ["#/internal-jobs", { hr: notOn("Internal job board"),
    gm: notOn("Internal job board"), manager: notOn("Internal job board"),
    employee: notOn("Internal job board"), it: FOR_HR }],
  ["#/job-boards", { hr: notOn("Job boards (Demo connectors)"),
    gm: notOn("Job boards (Demo connectors)"), manager: FOR_HR,
    employee: FOR_HR, it: FOR_HR }],
  ["#/verify-orders", { hr: notOn("Background check provider link"),
    gm: FOR_HR, manager: FOR_HR, employee: FOR_HR, it: FOR_HR }],
  ["#/people/recruiting/tags", { hr: notOn("Candidate tags and saved searches"),
    gm: notOn("Candidate tags and saved searches"),
    manager: notOn("Candidate tags and saved searches"),
    employee: FOR_HR, it: FOR_HR }],
];

for (const seat of SEATS) {
  test(`${seat}: each hiring extra is refused while its switch is off`,
    async ({ page }) => {
      await page.goto("/");
      await setSeat(page, seat);
      for (const [hash, want] of OFF) {
        await page.goto(`/${hash}`);
        await expect(h1(page)).toHaveText(want[seat]);
      }
    });
}

test("verify orders: HR switches it on, every other seat is refused",
  async ({ page }) => {
    await page.goto("/");
    await setSeat(page, "hr");
    await go(page, "#/hire-extras");
    const row = page.locator('li[data-feature="verifylink"]');
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row.getByText("On", { exact: true })).toBeVisible();

    await go(page, "#/verify-orders");
    await expect(h1(page)).toHaveText("Background check orders");
    await clean(page);

    for (const seat of ["gm", "manager", "employee", "it"] as const) {
      await setSeat(page, seat);
      await go(page, "#/verify-orders");
      await expect(h1(page)).toHaveText(FOR_HR);
      await expect(page.getByRole("heading", { name:
        "Background check orders", exact: true })).toHaveCount(0);
    }
  });
