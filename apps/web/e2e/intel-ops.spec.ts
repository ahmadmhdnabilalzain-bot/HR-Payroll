import { expect, test, type Page } from "@playwright/test";

/**
 * The intelligence and operations pack: each idea walked as the person
 * who uses it. The demo company is a bank, so kit and housing start off
 * and a test switches the sector.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test.beforeEach(({}, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
});

test("the calendar check warns from the company's own entries", async ({
  page }) => {
  await page.goto("/");
  await go(page, "#/intel/ops-settings");
  await expect(h1(page, "Insight and operations")).toBeVisible();
  await page.getByLabel("Warn when a Friday item overlaps the window").check();
  await page.getByLabel("Window starts").fill("12:30");
  await page.getByLabel("Window ends").fill("13:30");
  await page.getByLabel("From", { exact: true }).fill("2027-02-08");
  await page.getByLabel("To", { exact: true }).fill("2027-03-09");
  await page.getByRole("button", { name: "Save dates" }).click();
  await go(page, "#/intel/clash");
  await page.getByLabel("Date", { exact: true }).fill("2026-12-02");
  await expect(page.getByText(
    /Official holiday, private sector is on this date/))
    .toBeVisible();
  await page.getByLabel("Date", { exact: true }).fill("2026-12-04");
  await page.getByLabel("Starts").fill("13:00");
  await page.getByLabel("Ends").fill("14:00");
  await expect(page.getByText(
    /overlaps the Friday prayer window \(12:30 to 13:30\)/))
    .toBeVisible();
  await page.getByLabel("Date", { exact: true }).fill("2027-02-10");
  await page.getByLabel("Starts").fill("15:00");
  await page.getByLabel("Ends").fill("16:30");
  await expect(page.getByText(
    /Ramadan hours apply: the working day ends at 15:00/))
    .toBeVisible();
  await page.getByLabel("Date", { exact: true }).fill("2026-11-20");
  await expect(page.getByText(/Nothing in the company's calendar clashes/))
    .toBeVisible();
});

test("bus factor: a single holder is listed and a plan becomes a task",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/bus-factor");
    await expect(h1(page, "Bus-factor")).toBeVisible();
    const card = page.getByRole("listitem").filter({
      hasText: "System role: General manager" }).first();
    await expect(card).toContainText("Held by Khalid Al Nuaimi");
    await card.getByRole("button", { name: "Book the plan" }).click();
    await expect(card.getByText(/Plan booked as a task/)).toBeVisible();
  });

test("HR's Waiting for a decision stays four through all of it",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/bus-factor");
    await page.getByRole("button", { name: "Book the plan" }).first().click();
    await go(page, "#/intel/role-creep");
    await page.getByRole("button", { name: "Book a review" }).first().click();
    await go(page, "#/home");
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
  });

test("skills: the employee consents, the manager asks, only a yes joins",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, /Employee/);
    await go(page, "#/intel/skills");
    await expect(h1(page, "My skills")).toBeVisible();
    await page.getByLabel(/Let managers and HR use my confirmed skills/)
      .check();
    const row = page.getByRole("listitem").filter({
      hasText: "Reconciliation" }).first();
    await row.getByRole("button", { name: "Confirm" }).click();
    await asRole(page, /Team manager/);
    await go(page, "#/intel/skills");
    await page.getByLabel("Project", { exact: true }).fill("Archive clean-up");
    await page.getByRole("checkbox",
      { name: "Reconciliation", exact: true }).check();
    await page.getByLabel("From", { exact: true }).fill("2026-11-09");
    await page.getByRole("button", { name: "Post the gig" }).click();
    const gig = page.getByRole("listitem").filter({
      hasText: "Archive clean-up" }).first();
    await gig.getByRole("button", { name: /^Ask Jose/ }).click();
    await expect(gig.getByText("Asked, waiting")).toBeVisible();
    await asRole(page, /Employee/);
    await go(page, "#/intel/skills");
    await page.getByRole("button", { name: "Not this time" }).click();
    await asRole(page, /Team manager/);
    await go(page, "#/intel/skills");
    await expect(page.getByText("Not available for this one")).toBeVisible();
    await expect(page.getByText(/declined/i)).toHaveCount(0);
  });

test("1-on-1: private notes never reach the employee", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /Team manager/);
  await go(page, "#/intel/one-on-one/emp-017");
  await expect(page.getByText(/Seems stretched/)).toBeVisible();
  await page.getByLabel("Add a private note").fill("Plan the November cover");
  await page.getByRole("button", { name: "Save private note" }).click();
  await page.getByLabel("Add a topic to the agenda").fill("Training dates");
  await page.getByRole("button", { name: "Add topic" }).click();
  await page.getByLabel("An action you agreed").fill("Send the cut-off notes");
  await page.getByRole("button", { name: "Book as a task" }).click();
  await asRole(page, /Employee/);
  await go(page, "#/intel/one-on-one");
  await expect(page.getByText("Training dates")).toBeVisible();
  await expect(page.getByText("Send the cut-off notes")).toBeVisible();
  await expect(page.getByText(/Seems stretched|November cover/))
    .toHaveCount(0);
  await go(page, "#/intel/one-on-one/emp-018");
  await expect(h1(page, /Not available|This page is for/)).toBeVisible();
  await asRole(page, /HR/);
  await go(page, "#/intel/one-on-one");
  await expect(page.getByText(/Seems stretched|November cover/))
    .toHaveCount(0);
});

test("role review prompt shows its basis and never touches a grade",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/role-creep");
    const card = page.getByRole("listitem").filter({
      hasText: "Arjun Menon" }).first();
    await expect(card).toContainText("40% outside the profile");
    await expect(card).toContainText("by shared words");
    await card.getByRole("button", { name: "Book a review" }).click();
    await expect(card.getByText("A review is booked.")).toBeVisible();
  });

test("time to productivity shows milestones against a median, no score",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/ramp");
    const card = page.getByRole("listitem").filter({
      hasText: "Kavya Iyer" }).first();
    await expect(card).toContainText("First task done");
    await expect(card).toContainText("Past hires: median day");
    await expect(page.getByText(/score|rank/i)).toHaveCount(0);
  });

test("roll-call: start, test answers, escalate, close, report",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/roll-call");
    await page.getByRole("combobox", { name: "Who" }).selectOption({
      label: "Al Ain branch" });
    await page.getByRole("button", { name: "Start for 4 people" }).click();
    const card = page.getByRole("listitem").filter({
      hasText: "Al Ain branch" }).first();
    await expect(card.getByText("No answer yet (4)")).toBeVisible();
    await card.getByRole("button", { name: "Test: simulate 5 answers" })
      .click();
    await expect(card.getByText("No answer yet (0)")).toBeVisible();
    await expect(card.getByText(/Safe \(\d\)/)).toBeVisible();
    await asRole(page, /Employee/);
    await go(page, "#/intel/roll-call");
    await expect(page.getByRole("button", { name: "I am safe" }))
      .toHaveCount(0);
    await asRole(page, /HR/);
    await go(page, "#/intel/roll-call");
    await page.getByRole("button", { name: "Close roll-call" }).click();
    await expect(page.getByRole("button", { name: /Download PDF/ }).first())
      .toBeVisible();
  });

test("roll-call: a person answers for themselves and sees no list of others",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/roll-call");
    await page.getByRole("button", { name: /^Start for \d+ people/ }).click();
    await asRole(page, /Employee/);
    await go(page, "#/intel/roll-call");
    await page.getByRole("button", { name: "I need help" }).click();
    await expect(page.getByRole("button", { name: "I am safe" }))
      .toHaveCount(0);
    await asRole(page, /Team manager/);
    await go(page, "#/intel/roll-call");
    await expect(page.getByRole("heading", { name: /Need help \(1\)/ })
      .first()).toBeVisible();
  });

test("contractors: signals with their basis, no verdict, amounts mask",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/contractors");
    const card = page.getByRole("listitem").filter({
      hasText: "Daniel Okoye" }).first();
    await expect(card).toContainText("5 of 5 signals");
    await expect(card).toContainText("invoices in a row for the same amount");
    await expect(page.getByText(/AED 18,000/).first()).toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).click();
    await expect(page.getByText(/AED 18,000/)).toHaveCount(0);
    await expect(page.getByText(/is an employee/i)).toHaveCount(0);
    await page.getByRole("button", { name: /Show amounts/ }).click();
    await card.getByRole("button", { name: "Prompt for review" }).click();
    await expect(card.getByText(/Review booked for HR and legal/))
      .toBeVisible();
    await asRole(page, /IT manager/);
    await go(page, "#/intel/contractors");
    await expect(h1(page, /Not available|This page is for/)).toBeVisible();
  });

test("a bank hides kit and housing; a field business turns them on",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/intel/ppe");
    await expect(h1(page, "PPE and uniform is not on for your company"))
      .toBeVisible();
    await go(page, "#/intel/ops-settings");
    await page.getByLabel(/Sector profile/).selectOption("sme");
    await go(page, "#/intel/ppe");
    await expect(h1(page, "Kit and uniform")).toBeVisible();
    await page.getByRole("button", { name: "Book the reorder" }).first()
      .click();
    await expect(page.getByText("Reorder booked as a task.").first())
      .toBeVisible();
    // The exit checklist and the expiry list carry the module's lines.
    await go(page, "#/people/moves/leavers/emp-014");
    await page.getByRole("tab", { name: /Kit and uniform \(1\)/ }).click();
    await expect(page.getByText(/Branch blazer, size L/)).toBeVisible();
    await go(page, "#/people/papers/expiring");
    await expect(page.getByRole("heading", { name: "Kit and housing dates" }))
      .toBeVisible();
    await go(page, "#/intel/housing");
    await page.getByRole("button", { name: "Assign this bed" }).first()
      .click();
    await expect(page.getByText("Waiting for a bed")).toBeVisible();
    await go(page, "#/intel/ops-settings");
    await page.getByLabel("People per room, at most").fill("1");
    await page.getByLabel("Where you read it", { exact: true }).last()
      .fill("Municipality notice read by HR");
    await page.getByRole("button", { name: "Save limit" }).click();
    await go(page, "#/intel/housing");
    await expect(page.getByText(/over the limit your company entered/).first())
      .toBeVisible();
  });

test("IT sees none of the people-insight pages", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /IT manager/);
  for (const p of ["bus-factor", "skills", "ramp", "one-on-one",
    "role-creep", "clash"]) {
    await go(page, `#/intel/${p}`);
    await expect(h1(page, /Not available|This page is for/)).toBeVisible();
  }
});

test("the dark theme and the page hold at a narrow width", async ({
  page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  await go(page, "#/intel/ops-settings");
  await expect(h1(page, "Insight and operations")).toBeVisible();
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(wide).toBe(false);
});
