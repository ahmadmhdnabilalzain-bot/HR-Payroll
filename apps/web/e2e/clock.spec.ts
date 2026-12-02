import { expect, test, type Page } from "@playwright/test";

/**
 * Employee attendance logging, with a live fake camera and a set position (the
 * flags below make Chromium serve a test pattern and answer the
 * prompts). No real face is used or kept.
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

/** First use: the notice, agree, the camera, the photo, confirm. */
async function clockIn(page: Page, agree = true): Promise<void> {
  await clock(page).click();
  const notice = page.getByRole("dialog");
  await expect(notice.getByText(/Logging arrival records the time/))
    .toBeVisible();
  await notice.getByRole("button", { name: agree ? "Continue with the photo"
    : "Continue without the photo" }).click();
}

test("log-photo-place-bar-and-manager-board", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await expect(page.getByText("You have not logged attendance today."))
    .toBeVisible();
  await clockIn(page);
  const sheet = page.getByRole("dialog");
  await expect(sheet.locator("video")).toHaveAttribute("playsinline", "");
  await expect(sheet.locator("video")).toHaveJSProperty("muted", true);
  await expect(sheet.getByText(/does not prove who you are/)).toBeVisible();
  await sheet.getByRole("button", { name: /Take photo and log arrival/i })
    .click();
  await expect(sheet.getByText(/At Head office/)).toBeVisible();
  await expect(sheet.getByAltText(/photo just taken/)).toBeVisible();
  await sheet.getByRole("button", { name: /Confirm: log arrival/ }).click();
  await expect(page.getByText("You are working.")).toBeVisible();
  const bar = page.getByRole("status").filter({ hasText:
    "Time tracking is on" });
  await expect(bar).toBeVisible();
  await bar.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Time tracking is paused")).toBeVisible();
  await page.getByRole("button", { name: "Resume" }).click();
  await roleAs(page, /Team manager/);
  await hop(page, "#/time-off/team-today");
  await expect(page.getByText("07:55").first()).toBeVisible();
});

test("late-arrival-opens-an-item-with-next-steps", async ({ page }) => {
  await go(page, "#/me/clock");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await page.getByText("Demo controls").click();
  await page.getByLabel("Demo clock").selectOption("08:40");
  await clockIn(page, false);
  await expect(page.getByText(/Late: 40 min/)).toBeVisible();
  await roleAs(page, /Team manager/);
  await hop(page, "#/time-off/today");
  await expect(page.getByText(/Late: Jose Reyes/)).toBeVisible();
  await page.getByRole("link", { name: "Open the record" }).first().click();
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("Late arrival");
  await expect(page.getByRole("heading", { name: "What next" }))
    .toBeVisible();
});

test("offline-queue-badge-then-sent-and-undo-window", async ({ page }) => {
  await page.clock.install();
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await page.getByText("Demo controls").click();
  await page.getByLabel(/Online/).uncheck();
  await clockIn(page, false);
  await expect(page.getByText("Waiting to send").first()).toBeVisible();
  await page.getByLabel(/Online/).check();
  await expect(page.getByText("Waiting to send")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Undo \(/ })).toBeVisible();
  await page.clock.fastForward(125000);
  await expect(page.getByRole("button", { name: /^Undo \(/ }))
    .toHaveCount(0);
});

test("camera-refused-still-clocks-in-with-a-reason-and-an-hr-flag",
  async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () => Promise.reject(
        new DOMException("no", "NotAllowedError"));
    });
    await go(page, "#/");
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clockIn(page);
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText(/camera was not allowed/)).toBeVisible();
    await sheet.getByRole("button", { name: "Log arrival", exact: true })
      .click();
    await sheet.getByLabel(/No photo or place/).selectOption({
      label: "I did not allow the camera" });
    await sheet.getByRole("button", { name: /Confirm: log arrival/ }).click();
    await expect(page.getByText("You are working.")).toBeVisible();
    await roleAs(page, /HR/);
    await hop(page, "#/time-off/clock-log");
    await expect(page.getByText(/No photo or place/).first()).toBeVisible();
  });

test("away-from-site-needs-a-reason-and-photo-opens-for-hr-only",
  async ({ page, context }) => {
    await context.setGeolocation({ latitude: 25.2, longitude: 55.27 });
    await go(page, "#/");
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clockIn(page);
    const sheet = page.getByRole("dialog");
    await sheet.getByRole("button", { name: /Take photo and log arrival/i })
      .click();
    await expect(sheet.getByText(/Away from site: add a reason/).first())
      .toBeVisible();
    const confirm = sheet.getByRole("button", { name: /Confirm: log arrival/ });
    await expect(confirm).toBeDisabled();
    await sheet.getByLabel(/Away from site: add a reason/).selectOption({
      label: "At a client or partner" });
    await confirm.click();
    await roleAs(page, /Team manager/);
    await hop(page, "#/time-off/clock-log");
    await expect(page.getByText(/Photos are opened by HR only/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Open photo" }))
      .toHaveCount(0);
    await roleAs(page, /HR/);
    await hop(page, "#/time-off/clock-log");
    await expect(page.getByText(/Away from site/).first()).toBeVisible();
    await page.getByRole("button", { name: "Open photo" }).first().click();
    await expect(page.getByText(/This opening was logged/)).toBeVisible();
  });

test("clocking-leaves-the-october-headline-alone", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await clockIn(page, false);
  await roleAs(page, /General manager/);
  await hop(page, "#/");
  await expect(page.getByText("933,730.94").first()).toBeVisible();
});

test("my-attendance-month-words-marks-and-a-fix", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/attendance");
  await expect(page.getByRole("heading", { level: 1 }))
    .toHaveText("My attendance");
  await expect(page.getByText("Rest day").first()).toBeVisible();
  await expect(page.getByText("Present").first()).toBeVisible();
  await page.getByRole("button", { name: /^\d+ October: Present/ })
    .first().click();
  await page.getByRole("button", { name: "Fix this day" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel(/Reason/).selectOption({
    label: "I forgot to log my departure" });
  await form.getByRole("button", { name: "Ask for the fix" }).click();
  await expect(page.getByText(/Waiting for/).first()).toBeVisible();
  await page.getByRole("button", { name: "How is this worked out?" })
    .click();
  await expect(page.getByRole("dialog")
    .getByText(/engine's day sheet/)).toBeVisible();
});

test("notice-focus-disclosure-and-escape-logs-nothing", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Employee/);
  await hop(page, "#/me/clock");
  await clock(page).focus();
  await page.keyboard.press("Enter");
  const notice = page.getByRole("dialog");
  await expect(notice.getByRole("button", { name: "Continue with the photo" }))
    .toBeFocused();
  await expect(notice.getByText(/Provisional wording/)).toHaveCount(0);
  const how = notice.getByRole("button", { name: "How this is used" });
  await expect(how).toHaveAttribute("aria-expanded", "false");
  await how.click();
  await expect(how).toHaveAttribute("aria-expanded", "true");
  await expect(notice.getByText("Photos are deleted after 90 days."))
    .toBeVisible();
  await page.keyboard.press("Escape");
  await expect(notice).toBeHidden();
  await expect(page.getByText("You have not logged attendance today."))
    .toBeVisible();
  await expect(clock(page)).toBeFocused();
});

test("notice-buttons-fit-a-phone-with-the-disclosure-closed",
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go(page, "#/");
    await roleAs(page, /Employee/);
    await hop(page, "#/me/clock");
    await clock(page).click();
    const notice = page.getByRole("dialog");
    await expect(notice.getByRole("button", { name: "How this is used" }))
      .toBeVisible();
    // The sheet slides in; measure only once it has settled on the screen.
    await expect.poll(async () => (await notice.boundingBox())?.x)
      .toBe(0);
    for (const name of ["Continue with the photo",
      "Continue without the photo", "How this is used"]) {
      const box = await notice.getByRole("button", { name }).boundingBox();
      expect(box, name).not.toBeNull();
      expect(box!.height, name).toBeGreaterThanOrEqual(44);
      expect(box!.y + box!.height, name).toBeLessThanOrEqual(844);
      expect(box!.x, name).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, name).toBeLessThanOrEqual(390);
    }
  });

test("counsel-note-on-setup-for-hr-and-not-for-the-gm", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /^HR manager/);
  await hop(page, "#/setup/structure/devices");
  await expect(page.getByText(/Questions for counsel:/)).toBeVisible();
  await roleAs(page, /^General manager/);
  await hop(page, "#/setup/structure/devices");
  await expect(page.getByText(/Questions for counsel:/)).toHaveCount(0);
});
