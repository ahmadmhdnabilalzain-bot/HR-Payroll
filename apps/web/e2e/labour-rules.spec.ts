import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Labour rules: hire reminders, leavers, notice with leave and the
 * statutory reference, one walk each. State lives in the page (a
 * reload starts the story again), so pages are opened by hash. Every
 * page says "as we read it" or "a reminder, not a filing", never
 * "approved"; a figure the sources do not confirm is "Not computed".
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const field = (page: Page, label: RegExp) =>
  page.locator("label", { hasText: label });

test("hire reminders: dated, sourced, booked as a task, explained, " +
  "unconfirmed steps listed as Not computed", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/labourrules/hire");
  await expect(heading(page, "Hire reminders")).toBeVisible();
  const items = page.locator("[data-reminder]");
  await expect(items.first()).toBeVisible();
  await expect(items.first()).toContainText("not a filing");
  await expect(items.first().getByRole("link", { name: "Open the source" }))
    .toHaveAttribute("href", /^https:\/\//);
  const kav = page.locator("[data-reminder='work-permit-application']")
    .first();
  await expect(kav).toContainText("4 December 2026");
  await expect(kav).toContainText("As we read it");
  await kav.getByRole("button", { name: /^Book as a task/ }).click();
  await expect(kav.locator("[data-booked]")).toContainText(
    "Booked as a task");
  await kav.getByRole("link", { name: "Open My tasks" }).click();
  await expect(page).toHaveURL(/#\/me\/tasks/);
  await go(page, "#/labourrules/hire");
  await expect(kav.locator("[data-booked]")).toBeVisible();
  await kav.getByRole("button", { name: /^Explain: / }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("Rules used");
  await expect(drawer).toContainText("Rule id: hirePermitApplyWithinDays");
  await expect(drawer).toContainText("Official text");
  await page.keyboard.press("Escape");
  const nc = page.locator("[data-not-computed-list]");
  await expect(nc.locator("[data-not-computed]")).toHaveCount(4);
  await expect(nc).toContainText("no official day count was found");
  await expect(page.locator("main")).not.toContainText(/approved/i);
});

test("leavers: dues due 14 days on, the grace as information, the " +
  "cancel window Not computed", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/labourrules/exit");
  await expect(heading(page, "Leavers")).toBeVisible();
  const card = page.locator("[data-leaver='emp-014']");
  await expect(card).toContainText("29 October 2026");
  await expect(card).toContainText("within 14 days");
  await expect(card).toContainText("grace after the residence is " +
    "cancelled: 30 days");
  await expect(card.locator("[data-not-computed]")).toContainText(
    "Not computed");
  await expect(card).toContainText("Nothing has been cancelled or filed");
  await field(page, /^Residence category/).locator("select")
    .selectOption("long-term-residence");
  await expect(card).toContainText("cancelled: 180 days");
  await card.getByRole("button", { name: /^Book as a task/ }).click();
  await expect(card.locator("[data-booked]")).toBeVisible();
  await card.getByRole("button", { name: /^Explain: / }).click();
  await expect(page.getByRole("dialog")).toContainText("Rules used");
  await page.keyboard.press("Escape");
});

test("notice and leave: Article 35 start, the agreed-otherwise " +
  "switch, the explain drawer", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/labourrules/notice");
  await expect(heading(page, "Notice and leave")).toBeVisible();
  await field(page, /^Person/).locator("select").selectOption("emp-018");
  await field(page, /^Notice given on/).locator("input")
    .fill("2026-11-17");
  await field(page, /^Leave on that date/).locator("select")
    .selectOption("lr-004");
  const res = page.locator("[data-notice-result]");
  await expect(res.locator("[data-start]")).toHaveText("22 November 2026");
  await expect(res).toContainText("As we read it");
  await expect(res.locator("[data-last]")).not.toHaveText("");
  await page.getByLabel(/Both sides agreed another start date/).check();
  await field(page, /^Agreed start date/).locator("input")
    .fill("2026-11-10");
  await expect(page.getByRole("alert")).toContainText("after the notice");
  await field(page, /^Agreed start date/).locator("input")
    .fill("2026-11-30");
  await expect(res.locator("[data-start]")).toHaveText("30 November 2026");
  await res.getByRole("button", { name: /^Explain: / }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("DL 33 Art 35");
  await expect(drawer).toContainText("noticeStartAfterLeaveRule");
  await page.keyboard.press("Escape");
});

test("statutory reference: ILOE, the 85% test on the current run, " +
  "the steps and what we do not compute", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/labourrules/reference");
  await expect(heading(page, "Statutory reference")).toBeVisible();
  await field(page, /^Monthly basic salary/).locator("input")
    .fill("16000");
  await expect(page.locator("[data-iloe-result]")).toHaveAttribute(
    "data-iloe-result", "A");
  await field(page, /^Monthly basic salary/).locator("input")
    .fill("16000.01");
  await expect(page.locator("[data-iloe-result]")).toHaveAttribute(
    "data-iloe-result", "B");
  await expect(page.locator("[data-iloe]")).toContainText(
    "Employer duty for the ILOE subscription: Not computed");
  await expect(page.locator("[data-iloe]")).toContainText(
    "2023 MOHRE notice");

  const wps = page.locator("[data-wps]");
  await expect(field(page, /^Wages due/).locator("input"))
    .toHaveValue("933730.94");
  await expect(field(page, /^Transferred/).locator("input"))
    .toHaveValue("908430.94");
  await expect(wps.locator("[data-wps-held]")).toContainText("25,300.00");
  await expect(wps.locator("[data-wps-result]")).toContainText("97.29%");
  await expect(wps.locator("[data-wps-result]")).toHaveAttribute(
    "data-wps-result", "true");
  await field(page, /^Transferred/).locator("input").fill("700000");
  await expect(wps.locator("[data-wps-result]")).toHaveAttribute(
    "data-wps-result", "false");
  await expect(wps.locator("[data-annex] li")).toHaveCount(6);
  await expect(wps.locator("[data-annex]")).toContainText("monitoring");
  await wps.getByRole("button", { name: /^Explain: Wage Protection/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText("wpsPaidThreshold" +
    "Percent");
  await page.keyboard.press("Escape");

  const we = page.locator("[data-not-computed-list]");
  await expect(we).toContainText("GCC nationals");
  await expect(we).toContainText("Emiratisation items not confirmed");
  await expect(we.locator("[data-not-computed]")).toHaveCount(13);
  await expect(page.locator("main")).not.toContainText(
    /approved|compliant|certified/i);
});

test("every page masks amounts while Hide amounts is on", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "Hide amounts: top bar");
  await page.goto("/");
  await go(page, "#/labourrules/reference");
  await expect(page.locator("[data-wps-result]")).toBeVisible();
  await page.getByRole("button", { name: "Hide amounts" }).click();
  for (const hash of ["#/labourrules/hire", "#/labourrules/exit",
    "#/labourrules/notice", "#/labourrules/reference"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    if (hash.endsWith("reference")) {
      await expect(page.locator("[data-wps-held]")).toBeVisible();
    }
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value),
      ...[...document.querySelectorAll("[placeholder], [aria-label]")]
        .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
          e.getAttribute("aria-label") ?? ""}`)]);
    expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
  }
});

test("the IT manager and a line manager are outside these pages", async (
  { page }) => {
  await page.goto("/");
  for (const who of ["it", "manager"]) {
    await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
    await page.reload();
    await go(page, "#/labourrules/reference");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText("Statutory reference", { exact: true }))
      .toHaveCount(0);
    await expect(page.locator("[data-wps]")).toHaveCount(0);
  }
});

test("pages fit the phone: no sideways scroll", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await page.goto("/");
  for (const hash of ["#/labourrules/hire", "#/labourrules/exit",
    "#/labourrules/notice", "#/labourrules/reference"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth + 1);
    expect(wide, hash).toBe(false);
  }
});
