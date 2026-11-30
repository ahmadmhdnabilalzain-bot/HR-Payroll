import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/**
 * Fleet: cars and traffic fines. HR gives a car (a licence that ended is
 * refused), the system finds the driver of a fine and tells them, HR
 * asks the company to pay, the General manager signs off, recovery stays
 * a proposal, an employee sees only their own, IT sees none, Hide
 * amounts masks every figure, the reports download.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
});

test("a car goes only to a valid licence, with a handover checklist",
  async ({ page }) => {
    await page.goto("/#/fleet/vehicles");
    await expect(page.getByRole("heading", { level: 1,
      name: "Company cars" })).toBeVisible();
    await page.getByRole("link", { name: /Abu Dhabi 7 84410/ }).first()
      .click();
    await expect(page.getByText("Nobody").first()).toBeVisible();
    const pick = page.getByLabel("Person");
    await pick.selectOption("emp-018");
    await expect(page.locator("main p", { hasText:
      /driving licence on file has ended/i })).toBeVisible();
    await expect(page.getByRole("button", { name: "Give the car" }))
      .toBeDisabled();
    await pick.selectOption("emp-021");
    await expect(page.getByText(/Driving licence checked: valid until/))
      .toBeVisible();
    await page.getByLabel("Note (optional)").first().fill("Clean");
    await page.getByRole("button", { name: "Give the car" }).click();
    await expect(page.getByText(/Lina Khoury since/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Take the car back" }))
      .toBeVisible();
  });

test("the system finds the driver and tells them; the company pays only " +
  "after a sign-off", async ({ page }) => {
  await page.goto("/#/fleet/fines");
  await expect(page.getByText(/Fleet: \d+/).first()).toBeVisible();
  await page.getByRole("link", { name: /Exceeding.*Abu Dhabi 12 61794/ })
    .first().click();
  await expect(page.getByText(/Found by the system: Jose Reyes held/))
    .toBeVisible();
  await expect(page.getByText(/In the app on/)).toBeVisible();
  await page.getByRole("button", { name: "Pay by company" }).click();
  await expect(page.getByText(/waiting for the General manager's sign-off/)
    .first()).toBeVisible();
  await expect(page.getByText("Paid by company")).toHaveCount(0);

  await asRole(page, /General manager/);
  await expect(page.getByRole("button", { name: "Sign off" })).toBeVisible();
  await page.getByRole("button", { name: "Sign off" }).click();
  await expect(page.getByText(/Finance pays it; nothing is paid by this page/))
    .toBeVisible();
  await expect(page.getByText("Paid by company").first()).toBeVisible();
});

test("a fine with no driver on record waits for HR to pick one",
  async ({ page }) => {
    await page.goto("/#/item/fine/fine-003");
    await expect(page.getByText(/No driver on record/).first())
      .toBeVisible();
    await expect(page.getByRole("button", { name: /Propose recovery/ }))
      .toBeDisabled();
    await page.getByLabel("Driver").selectOption({ label: "Rafiq Hossain" });
    await page.getByRole("button", { name: "Use this driver" }).click();
    await expect(page.getByText("Picked by HR", { exact: false }).first())
      .toBeVisible();
  });

test("recovery is a proposal flagged for counsel; nothing is deducted",
  async ({ page }) => {
    await page.goto("/#/item/fine/fine-004");
    await page.getByRole("button",
      { name: "Propose recovery from the employee" }).click();
    await expect(page.getByText(/Counsel to confirm whether recovery from pay/))
      .toBeVisible();
    await expect(page.getByText(/Recovery from the employee: a proposal/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Record as recovered" }))
      .toHaveCount(0);
    await asRole(page, /General manager/);
    await page.getByRole("button", { name: "Sign off" }).click();
    await expect(page.getByText(/this page deducts nothing/)).toBeVisible();
    await asRole(page, /HR manager/);
    await page.getByRole("button", { name: "Record as recovered" }).click();
    await expect(page.getByText(/No pay data was changed here/)).toBeVisible();
  });

test("an employee sees only their own car and fines, and can dispute",
  async ({ page }) => {
    await page.goto("/");
    await asRole(page, /Employee/);
    await go(page, "#/fleet/mine");
    await expect(page.getByRole("heading", { level: 1,
      name: "Car and fines" })).toBeVisible();
    await expect(page.getByText(/Nimbus Aura/).first()).toBeVisible();
    await expect(page.getByText(/Exceeding the speed limit/).first())
      .toBeVisible();
    await expect(page.getByText(/Parking in a prohibited place/))
      .toHaveCount(0);
    await go(page, "#/item/fine/fine-002");
    await expect(page.getByRole("heading", { level: 1,
      name: "Item not available" })).toBeVisible();
    await go(page, "#/fleet/fines");
    await expect(page.getByRole("heading", { level: 1,
      name: "This page is for HR" })).toBeVisible();
    await go(page, "#/item/fine/fine-001");
    await page.getByRole("button", { name: "I have seen this fine" })
      .click();
    await page.getByRole("button", { name: "Dispute this fine" }).click();
    await page.getByLabel("Why it is wrong").fill("I was not driving");
    await page.getByRole("button", { name: "Send the dispute" }).click();
    await expect(page.getByText(/Disputed by/)).toBeVisible();
  });

test("the IT manager has no fleet", async ({ page }) => {
  await page.goto("/");
  await asRole(page, /IT manager/);
  await go(page, "#/fleet/vehicles");
  await expect(page.getByRole("heading", { level: 1,
    name: "This page is for HR" })).toBeVisible();
  await go(page, "#/item/vehicle/veh-003");
  await expect(page.getByRole("heading", { level: 1,
    name: "Item not available" })).toBeVisible();
});

test("fines never join Waiting for a decision", async ({ page }) => {
  await page.goto("/#/");
  // Home's "Waiting for a decision" list and the Operations count in
  // the left rail: the two places a waiting item would show.
  const waiting = async (): Promise<string> => {
    const list = page.locator('section[aria-labelledby="dec-title"]');
    await expect(list).toBeVisible();
    const ops = page.getByRole("navigation", { name: "Sections" })
      .getByRole("link", { name: /^Operations/ });
    return `${await list.innerText()}\n${await ops.innerText()}`;
  };
  const before = await waiting();
  await go(page, "#/item/fine/fine-001");
  await page.getByRole("button", { name: "Pay by company" }).click();
  await go(page, "#/item/fine/fine-004");
  await page.getByRole("button",
    { name: "Propose recovery from the employee" }).click();
  await go(page, "#/");
  const after = await waiting();
  expect(after).toBe(before);
  expect(after).not.toMatch(/fine|fleet|car/i);
});

test("vehicle papers are in Documents expiring", async ({ page }) => {
  await page.goto("/#/people/papers/expiring");
  await page.getByRole("button", { name: /^Vehicles/ }).click();
  await expect(page.getByText(/Abu Dhabi 12 61794/).first()).toBeVisible();
  await page.getByRole("link", { name: /Abu Dhabi 12 61794/ }).first()
    .click();
  await expect(page.getByRole("heading", { level: 1,
    name: /Vehicle registration|Vehicle insurance/ })).toBeVisible();
});

test("Hide amounts masks every figure on fines and the report",
  async ({ page }) => {
    await page.goto("/#/fleet/fines");
    await page.getByRole("button", { name: /Hide amounts/i }).first()
      .click();
    await expect(page.getByText("AED").first()).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
    await go(page, "#/fleet/report");
    await expect(page.locator("main")).not.toContainText(/AED\s*\d/);
  });

test("the report downloads as PDF, CSV and Excel", async ({ page }) => {
  await page.goto("/#/fleet/report");
  const wait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).nth(1).click();
  const file = await wait;
  expect(file.suggestedFilename()).toMatch(/traffic-fines-report.*\.pdf$/);
  const bytes = readFileSync(await file.path());
  expect(bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  const text = bytes.toString("latin1");
  expect(text).toContain("Zarqan Demo Bank");
  expect(text).toContain("ADP-26-");
  const menu = page.getByRole("button", { name: "Download as" }).nth(1);
  await menu.click();
  const csv = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /CSV/ }).click();
  expect((await csv).suggestedFilename()).toMatch(/\.csv$/);
  await menu.click();
  const xlsx = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Excel/ }).click();
  expect((await xlsx).suggestedFilename()).toMatch(/\.xlsx$/);
});
