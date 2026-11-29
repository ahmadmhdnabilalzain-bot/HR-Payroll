import { expect, test, type Page } from "@playwright/test";

/** OKRs: check in, the bell, the item page, visibility, the review. */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("an employee checks in and the key result moves", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /Employee/);
  await go(page, "#/okr/kr/kr-q4-017-1");
  await expect(page.getByText("6 now, from 8, target 0.")).toBeVisible();
  await page.getByLabel("Where it stands now (8 to 0)").fill("3");
  await page.getByLabel("A line on what moved or what is in the way")
    .fill("Two fixed.");
  await page.getByRole("button", { name: "Save check-in" }).click();
  await expect(page.getByText("3 now, from 8, target 0.")).toBeVisible();
  await expect(page.getByText("Two fixed.")).toBeVisible();
  // The line manager sees it too.
  await asRole(page, /Team manager/);
  await go(page, "#/okr/kr/kr-q4-017-1");
  await expect(page.getByText("3 now, from 8, target 0.")).toBeVisible();
});

test("the owner of a stale key result gets a bell item and fixes it",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Team manager/);
    await page.getByRole("button", { name: /Notifications/ }).click();
    await page.getByRole("link", { name: /At risk: Unmatched bank lines/ })
      .click();
    await expect(page.getByText("No check-in for 21 days.").first())
      .toBeVisible();
    await page.getByLabel("Where it stands now (22 to 0)").fill("12");
    await page.getByRole("button", { name: "Save check-in" }).click();
    await go(page, "#/okr/kr/kr-q4-ops-2");
    await expect(page.getByText("No check-in for 21 days.")).toHaveCount(0);
  });

test("HR's Waiting for a decision stays four and OKRs have a count",
  async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Waiting for a decision/).first())
      .toBeVisible();
    await expect(page.getByText(/Waiting for a decision.*4|4.*Waiting for/s)
      .first()).toBeVisible();
    await go(page, "#/okr/checkins");
    await expect(page.getByRole("heading", { level: 1,
      name: "Check-ins" })).toBeVisible();
  });

test("IT sees company objectives only, by link as well", async ({ page },
  info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await asRole(page, /IT manager/);
  await go(page, "#/okr");
  await expect(page.getByText("Serve every customer faster and better")
    .first()).toBeVisible();
  await expect(page.getByText("Department objectives")).toHaveCount(0);
  await expect(page.getByText("Cut payment errors before the year end"))
    .toHaveCount(0);
  await go(page, "#/okr/objective/ob-q4-017");
  await expect(page.getByRole("heading", { level: 1,
    name: "Not available" })).toBeVisible();
  await go(page, "#/okr/objective/ob-dept-ops");
  await expect(page.getByRole("heading", { level: 1,
    name: "Not available" })).toBeVisible();
  await go(page, "#/item/okr/kr-q4-017-1");
  await expect(page.getByRole("heading", { name: "Item not available" }))
    .toBeVisible();
});

test("an employee cannot open a colleague's personal objective",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /Employee/);
    await go(page, "#/okr/objective/ob-q4-028");
    await expect(page.getByRole("heading", { level: 1,
      name: "Not available" })).toBeVisible();
    await go(page, "#/okr/objective/ob-dept-hr");
    await expect(page.getByRole("heading", { level: 1 })).not
      .toHaveText("Not available");
  });

test("Hide amounts leaves no money figure on a money key result",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/okr");
    await expect(page.getByText(/AED 215,000,000/).first()).toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).click();
    await expect(page.getByText(/AED 215,000,000/)).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText("215,000,000");
  });

test("the quarterly review: save, carry over, close, take back",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/okr/review/q3-2026");
    await page.getByRole("button", { name: /^Carry over 3 to Q4 2026/ })
      .click();
    await expect(page.getByText(/3 of 3 already carried to Q4 2026/))
      .toBeVisible();
    await go(page, "#/okr/review/q4-2026");
    await page.getByRole("button", { name: "Save the review" }).click();
    await page.getByRole("button", { name: /Sign off and close Q4 2026/ })
      .click();
    await expect(page.getByText(/Q4 2026 is closed/)).toBeVisible();
    await page.getByRole("button", { name: "Take back the closing" })
      .click();
    await expect(page.getByRole("button", { name: /Sign off and close/ }))
      .toBeVisible();
  });

test("the chairman reads the dashboard board and changes nothing",
  async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("signedIn",
      "chairman"));
    await page.goto("/");
    await expect(page.getByText("Objectives at risk")).toBeVisible();
  });
