import { expect, test, type Page } from "@playwright/test";

/**
 * 24n people ideas: delegating inside who-signs authority (by keyboard,
 * by menu, by pointer), onion profiles, and empathetic mode.
 */
const GRACE = "Grace Wanjiru";
const KHALID = "Khalid Al Nuaimi";

const open = async (page: Page, hash: string): Promise<void> => {
  await page.goto("/");
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const as = async (page: Page, who: string): Promise<void> => {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
};

const card = (page: Page) => page.locator('[data-sample="rs-1"]');
const hrStep = (page: Page) =>
  card(page).locator('[data-drop-step="rs-1:hr"]');

test("keyboard only: pick a person, choose a step, delegate, undo",
  async ({ page }) => {
    await open(page, "#/intel/routing");
    await expect(page.getByRole("heading", { name:
      "Delegate within who signs" })).toBeVisible();
    // Select a person with the keyboard.
    await page.getByRole("button", { name: `Pick ${GRACE}` }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-live]")).toContainText(
      `${GRACE} is picked`);
    // Move to the step's button and press Enter.
    const drop = hrStep(page).locator("[data-drop-button]");
    await drop.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-live]")).toContainText(
      `${GRACE} now stands in for the HR manager step`);
    await expect(hrStep(page).locator("[data-delegation]")).toContainText(
      `Delegated to ${GRACE}`);
    await expect(page.getByText("Signs now: " + GRACE).first())
      .toBeVisible();
    // The toast has an Undo.
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(hrStep(page).locator("[data-delegation]")).toHaveCount(0);
  });

test("the Delegate to menu works without a pointer, and refuses " +
  "outside the chain's authority with a reason", async ({ page }) => {
  await open(page, "#/intel/routing");
  const menu = hrStep(page).locator("select");
  await menu.selectOption({ label: KHALID });
  await hrStep(page).getByRole("button", { name: "Delegate", exact: true })
    .click();
  await expect(page.locator("[data-refusal]")).toContainText(
    "Not delegated:");
  await expect(page.locator("[data-refusal]")).toContainText(
    "only that person can be chosen");
  await expect(hrStep(page).locator("[data-delegation]")).toHaveCount(0);
  await menu.selectOption({ label: GRACE });
  await hrStep(page).getByRole("button", { name: "Delegate", exact: true })
    .click();
  await expect(hrStep(page).locator("[data-delegation]")).toBeVisible();
});

test("a pointer drag onto a step delegates, the rules drawer opens, " +
  "and the audit trail has the old and new holder", async ({ page },
info) => {
  test.skip(info.project.name === "phone", "pointer drag: desktop");
  await page.setViewportSize({ width: 1280, height: 2600 });
  await open(page, "#/intel/routing");
  const chip = page.getByRole("button", { name: `Pick ${GRACE}` });
  const from = await chip.boundingBox();
  const to = await hrStep(page).boundingBox();
  expect(from).not.toBeNull();
  expect(to).not.toBeNull();
  await page.mouse.move(from!.x + 10, from!.y + 10);
  await page.mouse.down();
  await page.mouse.move(to!.x + 40, to!.y + 20, { steps: 8 });
  await page.mouse.up();
  await expect(hrStep(page).locator("[data-delegation]")).toContainText(
    `Delegated to ${GRACE}`);
  await hrStep(page).getByRole("button", { name: "Rules used" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Never the person who asked");
  await page.keyboard.press("Escape");
  await page.goto("/#/reports/audit");
  await expect(page.getByText(/delegated the HR manager step/).first())
    .toBeVisible();
  await expect(page.getByText(/Before: .*After: /).first()).toBeVisible();
});

test("a person profile opens the five facts first, then layers one " +
  "by one", async ({ page }) => {
  await open(page, "#/people/emp-017");
  const onion = page.locator("[data-onion]");
  await expect(onion).toBeVisible();
  for (const f of ["role", "today", "leave", "requests", "contact"]) {
    await expect(onion.locator(`[data-fact="${f}"]`)).toBeVisible();
  }
  await expect(onion.locator("[data-layer]")).toHaveCount(1);
  await onion.getByRole("button", { name: "More", exact: true }).click();
  await expect(onion.getByText("Staff number")).toBeVisible();
  await expect(onion.locator("[data-layer]")).toHaveCount(2);
  await onion.getByRole("button", { name: "Pay and contract" }).click();
  await expect(onion.getByText(/Net pay/)).toBeVisible();
  const hide = page.getByRole("button", { name: /Hide amounts/ }).first();
  if (await hide.isVisible()) {
    await hide.click();
    await expect(onion.locator("li", { hasText: /Net pay/ }))
      .not.toContainText(/\d,\d{3}/);
  }
  await onion.getByRole("button", { name: "History" }).click();
  await expect(onion.getByText("Joined the company")).toBeVisible();
});

test("the IT seat is never offered the pay layer", async ({ page }) => {
  await open(page, "#/people/emp-017");
  await as(page, "it");
  const onion = page.locator("[data-onion]");
  await expect(onion).toBeVisible();
  await onion.getByRole("button", { name: "More", exact: true }).click();
  await expect(onion.getByRole("button", { name: "Pay and contract" }))
    .toHaveCount(0);
  await expect(onion.getByText(/Net pay/)).toHaveCount(0);
});

test("empathetic mode: on by default, an event hides celebrations " +
  "neutrally, HR sees only a neutral note, and it can be switched off",
async ({ page }) => {
  await open(page, "#/uxpeople");
  await expect(page.getByRole("heading", { name: "People care" }))
    .toBeVisible();
  await expect(page.locator("[data-empathy-toggle]")).toHaveText(
    "Turn off");
  const form = page.locator("[data-care-form] select");
  await form.nth(0).selectOption({ label: GRACE });
  await form.nth(1).selectOption("hospital");
  await page.getByRole("button", { name: "Record the event" }).click();
  const held = page.locator("[data-held]");
  await expect(held).toContainText(GRACE);
  await expect(held).toContainText("a recorded personal event (HR only)");
  await expect(held).not.toContainText(/hospital|bereave|redundan/i);
  await page.locator("[data-empathy-toggle]").click();
  await expect(page.getByText("Empathetic mode is off, so nothing is " +
    "hidden.")).toBeVisible();
  await page.locator("[data-empathy-toggle]").click();
  // A non-HR seat is turned away from the page.
  await as(page, "employee");
  await expect(page.getByText("Only HR and the General Manager use this " +
    "page.")).toBeVisible();
});
