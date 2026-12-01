import { expect, test, type Locator, type Page } from "@playwright/test";

/** Engagement extras: Polls, and recognition points with rewards. Both are
 * off until HR switches them on at #/engage-extras. Same sign-in key as
 * engage.spec.ts; the switches stay for the tab, across a role change. */
async function open(page: Page, hash: string, role = "hr"): Promise<void> {
  await page.addInitScript((r) => {
    localStorage.setItem("signedIn", r);
  }, role);
  await page.goto(`/${hash}`);
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

/** Another role in the same tab. A fragment-only goto would not reload,
 * so the sign-in key is read again with a reload, then the hash is set. */
async function asRole(page: Page, hash: string,
  role: string): Promise<void> {
  await page.addInitScript((r) => {
    localStorage.setItem("signedIn", r);
  }, role);
  await page.reload();
  await go(page, hash);
}

/** One feature's card on the Setup page (its heading is the title). */
const card = (page: Page, title: string): Locator =>
  page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });

const POLLS = "Polls";
const POINTS = "Recognition points and rewards";

/** Currency words that must not show on the points pages. */
const MONEY = /AED|dhs|د\.إ|[$€£]/i;

test("HR switches Polls on from Setup, and its pages open",
  async ({ page }) => {
  await open(page, "#/engage-extras");
  await expect(card(page, POLLS).getByText("Off", { exact: true }))
    .toBeVisible();
  await go(page, "#/engage/polls");
  await expect(page.getByRole("heading", { level: 1, name: "Not available" }))
    .toBeVisible();
  await go(page, "#/engage-extras");
  await card(page, POLLS).getByRole("button", { name: "Switch on" })
    .click();
  await expect(card(page, POLLS).getByText("On", { exact: true }))
    .toBeVisible();
  await go(page, "#/engage/polls");
  await expect(page.getByRole("heading", { level: 1, name: POLLS,
    exact: true })).toBeVisible();
});

test("HR builds a poll, publishes it, and the poll list shows it",
  async ({ page }) => {
    await open(page, "#/engage-extras");
    await card(page, POLLS).getByRole("button", { name: "Switch on" })
      .click();
    await go(page, "#/engage/poll-builder");
    await page.getByLabel("Question", { exact: true })
      .fill("Is the canteen open late?");
    await page.getByLabel("Option 1", { exact: true }).fill("Yes");
    await page.getByLabel("Option 2", { exact: true }).fill("No");
    await page.getByLabel("Who is asked", { exact: true })
      .selectOption({ label: "Whole company" });
    await page.getByLabel("Anonymous votes (no names are kept)").check();
    await page.getByLabel(/Smallest group for results/).fill("5");
    // The dates default to the demo's own today and fourteen days on,
    // so the poll is open on the demo date.
    await page.getByRole("button", { name: "Publish poll" }).click();
    await expect(page.getByText("Is the canteen open late?").first())
      .toBeVisible();
    await go(page, "#/engage/polls");
    await expect(page.getByRole("link", { name: /Is the canteen open late/ }))
      .toBeVisible();
  });

test("an employee cannot open the poll builder, by URL", async ({ page }) => {
  await open(page, "#/engage-extras");
  await card(page, POLLS).getByRole("button", { name: "Switch on" })
    .click();
  await asRole(page, "#/engage/poll-builder", "employee");
  await expect(page.getByRole("heading", { level: 1, name: "Not available" }))
    .toBeVisible();
});

test("a manager cannot open the rewards catalogue, by URL",
  async ({ page }) => {
  await open(page, "#/engage-extras");
  await card(page, POINTS).getByRole("button", { name: "Switch on" })
    .click();
  await asRole(page, "#/engage/rewards", "manager");
  await expect(page.getByRole("heading", { level: 1, name: "Not available" }))
    .toBeVisible();
});

test("HR sees the rewards catalogue; an employee gets Not available",
  async ({ page }) => {
    await open(page, "#/engage-extras");
    await card(page, POINTS).getByRole("button", { name: "Switch on" })
      .click();
    await go(page, "#/engage/rewards");
    await expect(page.getByRole("heading", { level: 1,
      name: "Rewards catalogue" })).toBeVisible();
    await expect(page.getByText("Desk plant", { exact: true })).toBeVisible();
    await asRole(page, "#/engage/rewards", "employee");
    await expect(page.getByRole("heading", { level: 1,
      name: "Not available" })).toBeVisible();
  });

test("an employee can open redeem: catalogue in points, no money",
  async ({ page }) => {
    await open(page, "#/engage-extras");
    await card(page, POINTS).getByRole("button", { name: "Switch on" })
      .click();
    await asRole(page, "#/engage/redeem", "employee");
    const region = page.getByRole("region", { name: "Request a reward" });
    await expect(region.getByText("Desk plant", { exact: true }))
      .toBeVisible();
    await expect(region.getByText(/Costs \d+ points/).first()).toBeVisible();
    await expect(region).not.toContainText(MONEY);
  });

test("a seat cannot sign off its own redemption", async ({ page }) => {
  await open(page, "#/engage-extras", "hr");
  await card(page, POINTS).getByRole("button", { name: "Switch on" })
    .click();
  // HR's name, from the Setup change log the switch just wrote.
  const who = page.locator("[data-edit]").first().locator("span").nth(1);
  const name = ((await who.textContent()) ?? "").split(",")[0]!.trim();
  expect(name.length).toBeGreaterThan(0);
  // The General manager thanks HR with 20 points, so HR can ask.
  await asRole(page, "#/engage/give", "gm");
  await page.getByLabel("Who are you thanking?").selectOption({ label: name });
  await page.getByLabel("Your thanks").fill("Thank you for the handover.");
  await page.getByRole("group", { name: /Points to give/ })
    .getByRole("button", { name: "20", exact: true }).click();
  await page.getByRole("button", { name: "Post my thanks" }).click();
  await asRole(page, "#/engage/redeem", "hr");
  await page.getByRole("listitem").filter({ has: page.getByText(
    "Certificate of thanks", { exact: true }) })
    .getByRole("button", { name: "Request", exact: true }).click();
  await go(page, "#/engage/points");
  await expect(page.getByText("Waiting for HR", { exact: true }))
    .toBeVisible();
  await go(page, "#/engage/rewards");
  await expect(page.getByText("No requests are waiting.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign off" })).toHaveCount(0);
});

test("no points page shows an amount of money", async ({ page }) => {
  await open(page, "#/engage-extras");
  await card(page, POINTS).getByRole("button", { name: "Switch on" })
    .click();
  const pages: [string, string][] = [
    ["#/engage/points", "My points"],
    ["#/engage/redeem", "Request a reward"],
    ["#/engage/rewards", "Rewards catalogue"],
    ["#/engage/points-report", "Points report"],
  ];
  for (const [hash, title] of pages) {
    await go(page, hash);
    const region = page.getByRole("region", { name: title });
    await expect(region).toBeVisible();
    await expect(region).not.toContainText(MONEY);
  }
  await asRole(page, "#/engage/points", "employee");
  await expect(page.getByRole("region", { name: "My points" }))
    .not.toContainText(MONEY);
});
