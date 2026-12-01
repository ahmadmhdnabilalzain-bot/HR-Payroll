import { expect, test } from "@playwright/test";
import { PRODUCT_NAME } from "../src/brand";

test("loads-in-english", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html[lang=en][dir=ltr]")).toHaveCount(1);
  await expect(page).toHaveTitle(`Home · ${PRODUCT_NAME.en}`);
  await page.evaluate(() => { location.hash = "#/reports/variance"; });
  await expect(page).toHaveTitle(
    `Variance against last month · ${PRODUCT_NAME.en}`);
  await expect(page.getByText("demo: fictional data")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

/* 24ca: Arabic is no longer hidden. The language button is always in
 * the bar, says the review status once (its tooltip), and switches the
 * whole page right to left and back. */
test("arabic-is-always-offered", async ({ page }) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "العربية" });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("title", /not been reviewed by a/);
  await expect(page.getByRole("note")).toHaveCount(0);
});

test("switches-to-arabic and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "العربية" }).click();
  await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
  await page.reload();
  await expect(page.locator("html[lang=ar][dir=rtl]")).toHaveCount(1);
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html[lang=en][dir=ltr]")).toHaveCount(1);
});

test("an entry survives a reload, and reset clears it", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/pay-run/fix");
  const open = page.getByRole("button", { name: "Enter IBAN" });
  await expect(open.first()).toBeVisible();
  const before = await open.count();
  await open.first().click();
  await page.getByRole("button", { name: "Fill from bank letter" }).click();
  await page.getByRole("button", { name: "Save and check" }).click();
  await expect(open).toHaveCount(before - 1);
  // The IBAN is entered as its chip lands (a moment after the form
  // closes); wait until the tab holds it, then reload.
  await page.waitForFunction(() => Object.keys(sessionStorage).some(
    (k) => k.startsWith("mubinflow-demo-story") &&
      /"ibans":\{"/.test(sessionStorage.getItem(k) ?? "")));
  // The story is kept in the tab: a reload does not undo the entry.
  await page.reload();
  await expect(open).toHaveCount(before - 1);
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitem", { name: "Reset the demo story" }).click();
  await expect(open).toHaveCount(before);
});

test("dark-theme", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  // On a desktop the four-way theme switch sits in the display menu
  // (top bar); on a phone it sits in the one overflow menu (the avatar).
  const desk = page.getByRole("button", { name: "Display and language" });
  if (await desk.isVisible()) {
    await desk.click();
    await page.getByRole("radio", { name: "Ink" }).click();
  } else {
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitem", { name: "Switch to dark theme" })
      .click();
  }
  await expect(page.locator("html[data-theme=dark]")).toHaveCount(1);
  await expect.poll(() => page.evaluate(() =>
    getComputedStyle(document.body).backgroundColor))
    .toBe("rgb(14, 18, 23)");
});

test("palette-runs-an-action", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill("theme");
  await page.keyboard.press("Enter");
  await expect(page.locator("html[data-theme=dark]")).toHaveCount(1);
});

test("no-horizontal-scroll", async ({ page }) => {
  await page.goto("/");
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});
