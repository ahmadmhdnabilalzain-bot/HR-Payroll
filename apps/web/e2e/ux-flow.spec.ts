import { expect, test, type Page } from "@playwright/test";

/**
 * U24 flow helpers (LEDGER 24n), desktop and phone: the leave day
 * picker with team cover (words and counts, keyboard, 44 px, Arabic),
 * the live letter preview that gates Send and Download, sample data on
 * empty screens (labelled, reversible), and the Home sign-off
 * confirmation sheet (the count of 4 holds until Confirm).
 */
async function openAs(page: Page, who: string, hash: string,
  prefs?: object): Promise<void> {
  await page.addInitScript(([w, p]) => {
    localStorage.setItem("signedIn", w as string);
    if (p !== null) localStorage.setItem("prefs", JSON.stringify(p));
  }, [who, prefs ?? null]);
  await page.goto("about:blank");
  await page.goto(`/${hash}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const asRole = async (page: Page, name: string | RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
};

test("leave picker: cover in words, keys, 44 px targets", async ({ page }) => {
  await openAs(page, "employee", "#/me/leave");
  await page.getByRole("button", { name: "Request leave" }).click();
  const picker = page.getByTestId("leave-picker");
  await expect(picker).toBeVisible();
  const days = picker.locator("button[data-day]");
  expect(await days.count()).toBeGreaterThan(27);
  // Every day says its cover in words, never by colour alone.
  const words = /Nobody else off|\d+ of \d+ off|Short-staffed|Day off/;
  for (const i of [0, 7, 14, 20]) {
    expect(await days.nth(i).getAttribute("aria-label")).toMatch(words);
  }
  const box = await days.first().boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(40);
  // Arrow keys move, Enter picks the first day, then the last.
  await picker.locator("button[data-day][tabindex='0']").focus();
  const at = async (): Promise<string> => page.evaluate(() =>
    (document.activeElement as HTMLElement).dataset["day"] ?? "");
  const a = await at();
  await page.keyboard.press("ArrowRight");
  const b = await at();
  expect(b > a).toBe(true);
  await page.keyboard.press("Enter");
  await expect(picker.getByText(/Chosen:/)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(picker.getByText(/Chosen: \d+\D+\d+/)).toBeVisible();
  // The explain drawer says the minimum is a default.
  await picker.getByRole("button", { name: "How this is worked out" })
    .click();
  await expect(page.getByRole("dialog").last()).toContainText("50%");
  await page.keyboard.press("Escape");
});

test("leave picker in Arabic: mirrored, same words", async ({ page }) => {
  await openAs(page, "employee", "#/me/leave", { lang: "ar" });
  await page.getByRole("button", { name: "طلب إجازة" }).click();
  const picker = page.getByTestId("leave-picker");
  await expect(picker).toBeVisible();
  await expect(picker.locator("button[data-day]").first())
    .toHaveAttribute("aria-label", /في إجازة|يوم عطلة|نقص/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("letter preview: Send and Download only after reading, Arabic RTL",
  async ({ page }) => {
    await openAs(page, "employee", "#/me/ask");
    await page.getByRole("link", { name: /^Salary certificate/ }).click();
    const prev = page.getByTestId("letter-preview");
    await expect(prev).toBeVisible();
    await expect(prev.getByRole("article")).toBeVisible();
    const send = prev.getByRole("button", { name: /^Send to / });
    await expect(send).toHaveCount(0);
    await expect(prev.getByRole("button", { name: "Download PDF" }))
      .toHaveCount(0);
    await prev.getByLabel("I have read the letter as it will be sent")
      .check();
    await expect(send).toBeVisible();
    await expect(prev.getByRole("button", { name: "Download PDF" }))
      .toBeVisible();
    // Changing a field clears the tick: what is sent was previewed.
    await page.getByLabel("What it is for").selectOption("Credit card");
    await expect(send).toHaveCount(0);
    await prev.getByRole("button", { name: "العربية" }).click();
    await expect(prev.locator("[data-preview-dir]"))
      .toHaveAttribute("data-preview-dir", "rtl");
    await prev.getByRole("button", { name: "English" }).click();
    await expect(prev.locator("[data-preview-dir]"))
      .toHaveAttribute("data-preview-dir", "ltr");
  });

test("sample data: load, labelled rows, remove, figures unchanged",
  async ({ page }) => {
    await openAs(page, "hr", "#/intel/law");
    const load = page.getByRole("button", { name: "Load sample data" });
    await expect(load).toBeVisible();
    const box = await load.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await load.click();
    const rows = page.getByTestId("sample-rows");
    await expect(rows).toContainText("Sample data: fictional rows");
    await expect(rows.getByText("Sample", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Remove sample data" }).click();
    await expect(load).toBeVisible();
    await expect(page.getByTestId("sample-rows")).toHaveCount(0);
    // The default story is untouched, loaded or not.
    await load.click();
    await go(page, "#/home");
    await expect(page.locator("main")).toContainText("933,730.94");
    await go(page, "#/reports/audit");
    await expect(page.locator("main")).toContainText(
      /loaded sample data on the Suggested changes screen/);
  });

test("Home sign-off: a confirmation sheet; the count holds until Confirm",
  async ({ page }) => {
    // HR's count of 4 is the headline; the General manager has sign-offs.
    await openAs(page, "hr", "#/home");
    await expect(page.getByRole("heading",
      { name: /^Waiting for a decision\s*4/ }).first()).toBeVisible();
    await openAs(page, "gm", "#/home/decisions");
    const head = page.getByRole("heading",
      { name: /^Waiting for a decision\s*\d+/ }).first();
    const num = async (): Promise<number> => Number(
      ((await head.innerText()).match(/\d+/) ?? ["-1"])[0]);
    const n0 = await num();
    expect(n0).toBeGreaterThan(0);
    const panel = page.locator("section[aria-labelledby=approvals-title]");
    const rows = panel.locator("button:not([disabled])", { hasText:
      /^Sign off$/ });
    const before = await rows.count();
    expect(before).toBeGreaterThan(0);
    await rows.first().click();
    const sheet = page.getByTestId("signoff-sheet");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("You are signing off");
    await expect(sheet).toContainText("Signing as");
    await expect(sheet).toContainText("What happens next");
    await expect(sheet).toContainText(`stays at ${n0}`);
    // Esc closes it and nothing changes.
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
    await expect(rows).toHaveCount(before);
    expect(await num()).toBe(n0);
    // Focus stays inside the sheet while it is open.
    await rows.first().click();
    for (let i = 0; i < 5; i++) await page.keyboard.press("Tab");
    expect(await page.evaluate(() =>
      document.activeElement?.closest("dialog") !== null)).toBe(true);
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(rows).toHaveCount(before);
    expect(await num()).toBe(n0);
    // Confirm decides, and only then.
    await rows.first().click();
    await page.getByRole("button", { name: "Confirm sign-off" }).click();
    await expect(page.getByText(/Decision recorded/).first()).toBeVisible();
    await expect(rows).toHaveCount(before - 1);
  });
