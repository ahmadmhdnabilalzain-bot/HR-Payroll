import { expect, test, type Locator, type Page } from "@playwright/test";

/**
 * Work sites and the geofence at clock-in (spec C5). The demo's location
 * is the Demo location choice, never a real reading; the fake camera
 * flags make Chromium serve a test pattern. No real face is used or kept.
 */
test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream"] },
  permissions: ["camera", "geolocation"],
  geolocation: { latitude: 24.4539, longitude: 54.3773 },
});

const go = async (page: Page, hash: string): Promise<void> => {
  await page.goto(`/${hash}`);
  await page.getByRole("heading", { level: 1 }).waitFor();
};

const hop = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.getByRole("heading", { level: 1 }).waitFor();
};

const roleAs = async (page: Page, name: string | RegExp): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};

const clock = (page: Page) => page.getByRole("button",
  { name: "Log arrival", exact: true }).first();

/**
 * First use: the notice (a dialog headed "Before you log attendance", with
 * its lead sentence), then continue with the photo (the default capture
 * mode is photo and location), so the sheet is open.
 */
async function clockIn(page: Page): Promise<void> {
  await clock(page).click();
  const notice = page.getByRole("dialog");
  await expect(notice.getByRole("heading",
    { name: "Before you log attendance", exact: true })).toBeVisible();
  await expect(notice.getByText(
    "Logging arrival records the time, and your location is read once.",
    { exact: true })).toBeVisible();
  await notice.getByRole("button",
    { name: "Continue with the photo", exact: true }).click();
}

const takePhoto = (sheet: Locator) => sheet
  .getByRole("button", { name: /Take photo and log arrival/i });

/** HR turns the geofence on from the Feature switches page. */
async function geofenceOn(page: Page): Promise<void> {
  await go(page, "#/");
  await roleAs(page, /HR/);
  await hop(page, "#/feature-switches");
  const row = page.locator('[data-feature="geofence"]');
  await row.getByRole("button", { name: /: Off$/ }).click();
  await expect(row.getByRole("button", { name: /: On$/ })).toBeVisible();
}

test("switch-off-keeps-the-default-clock-in-story", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await clockIn(page);
  const sheet = page.getByRole("dialog");
  await takePhoto(sheet).click();
  await expect(sheet.getByText(/At Head office/)).toBeVisible();
  await expect(sheet.getByLabel("Demo location")).toHaveCount(0);
  await expect(sheet.getByRole("button", { name: "Request a correction" }))
    .toHaveCount(0);
});

test("geofence-180m-outside-is-refused-when-company-refusal-is-on",
  async ({ page }) => {
    await geofenceOn(page);
    // Ruling 12: refusal is the company setting, off by default. It is
    // switched on the geofence row of Feature switches, beside the switch.
    const row = page.locator('[data-feature="geofence"]');
    await row.getByRole("button", {
      name: "Refuse outside the site: off (turn on)" }).click();
    await expect(row.getByRole("button", {
      name: "Refuse outside the site: on (turn off)" }))
      .toHaveAttribute("aria-pressed", "true");
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clockIn(page);
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Demo location").selectOption({
      label: "Head office, 180 m outside" });
    await expect(sheet.getByText(
      "You are outside Head office, 200 to 500 m away."))
      .toBeVisible();
    await expect(sheet.getByText(/Logging here is refused/)).toBeVisible();
    await expect(sheet.getByRole("button", { name: "Request a correction" }))
      .toBeVisible();
    await takePhoto(sheet).click();
    await expect(sheet.getByRole("button", { name: /Confirm: log arrival/ }))
      .toBeDisabled();
  });

test("an-outside-clock-in-is-flagged-for-hr-while-refusal-is-off",
  async ({ page }) => {
    // One rule for every site (no per-site rule): with the company refusal
    // setting off, the outside clock-in is allowed, flagged, and no reason
    // is asked for.
    await geofenceOn(page);
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clockIn(page);
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Demo location").selectOption({
      label: "Head office, 180 m outside" });
    await expect(sheet.getByText(
      "You are outside Head office, 200 to 500 m away."))
      .toBeVisible();
    await expect(sheet.getByText("This will be flagged for HR.",
      { exact: true })).toBeVisible();
    await expect(sheet.getByText(/Logging here is refused/)).toHaveCount(0);
    await expect(sheet.getByLabel(/Why you are away from Head office/))
      .toHaveCount(0);
    await takePhoto(sheet).click();
    const confirm = sheet.getByRole("button", { name: /Confirm: log arrival/ });
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(page.getByText("You are working.")).toBeVisible();
  });

test("work-sites-page-is-reachable-by-hr-only", async ({ page }) => {
  await geofenceOn(page);
  await hop(page, "#/time-off/work-sites");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("Work sites and geofence");
  await expect(page.getByLabel("Demo location")).toBeVisible();
  await roleAs(page, /Employee/);
  await hop(page, "#/time-off/work-sites");
  await expect(page.getByRole("heading", { name: "This page is for HR" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Work sites and geofence" }))
    .toHaveCount(0);
});

test("the-register-filters-outside-the-site-with-a-count",
  async ({ page }) => {
    // Refusal is off (the company default), so the outside clock-in is
    // recorded and flagged for HR. There is no per-site rule to set.
    await geofenceOn(page);
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clockIn(page);
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Demo location").selectOption({
      label: "Head office, 180 m outside" });
    await takePhoto(sheet).click();
    await sheet.getByRole("button", { name: /Confirm: log arrival/ }).click();
    await roleAs(page, /HR/);
    await hop(page, "#/time-off/clock-log");
    await page.getByRole("button", { name: "Outside the site",
      exact: true }).click();
    await expect(page.getByText(/1 outside a site/)).toBeVisible();
    await expect(page.getByText(/1 flagged for HR/)).toBeVisible();
    await expect(page.getByText(/outside Head office/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Add an override note" }).first()
      .click();
    await page.getByLabel("Override note").fill("Visiting the client.");
    await page.getByRole("button", { name: "Save the note" }).click();
    await expect(page.getByText(/Override by .*Visiting the client\./))
      .toBeVisible();
  });
