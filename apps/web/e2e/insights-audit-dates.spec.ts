import { expect, test, type Page } from "@playwright/test";

/**
 * Insights date audit (owner order), desktop and phone: the demo day is
 * 2026-10-27 and nothing in Insights may show a later date. As HR on a
 * fresh load, every route is read (visible text and aria-labels), also
 * after Run now, connecting TikTok and adding the example alert rules.
 */
const LAST = "2026-10-27";
const ROUTES = [
  "website", "website/detail", "website/connect", "social",
  "social/detail", "social/connect/instagram", "social/linkedin",
  "social/instagram", "social/facebook", "social/tiktok",
  "social/snapchat", "social/x", "social/youtube",
  "analysis/acquisition", "analysis/campaigns", "analysis/funnel",
  "analysis/content", "analysis/compare", "saved", "schedules",
  "alerts", "access", "privacy", "import",
];
const MON = "(?:Nov|Dec)[a-z]*";
const LATE: readonly RegExp[] = [
  /\b(\d{4})-(\d\d)-(\d\d)\b/g,
  new RegExp(`\\b\\d{1,2}\\s+${MON}\\b`, "gi"),
  new RegExp(`\\b${MON}\\.?\\s+\\d{1,2}\\b`, "gi"),
  /\b\d{1,2}\s+[A-Za-z]{3,9}\.?,?\s+(20(?:2[7-9]|[3-9]\d))\b/g,
  /\b[A-Za-z]{3,9}\.?\s+\d{1,2},?\s+(20(?:2[7-9]|[3-9]\d))\b/g,
  /\b(?:November|December|Nov|Dec)\s+2026\b/gi,
  /(?:نوفمبر|ديسمبر|تشرين الثاني|كانون الأول)/g,
];

/** Every late date in a text: an ISO date after the demo day, a
 * November or December day, or a day in 2027 and later. */
export function lateDates(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(LATE[0]!)) {
    if (m[0] > LAST && Number(m[1]) >= 2026) out.push(m[0]);
  }
  for (const re of LATE.slice(1)) {
    for (const m of text.matchAll(re)) out.push(m[0]);
  }
  return out;
}

async function read(page: Page): Promise<string> {
  return page.evaluate(() => {
    const labels = [...document.querySelectorAll(
      "[aria-label],[title],[alt]")].map((e) =>
      `${e.getAttribute("aria-label") ?? ""} ${e.getAttribute("title")
        ?? ""} ${e.getAttribute("alt") ?? ""}`);
    return `${document.body.innerText}\n${labels.join("\n")}`;
  });
}

async function check(page: Page, where: string): Promise<void> {
  await page.waitForTimeout(150);
  expect(lateDates(await read(page)), where).toEqual([]);
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
}

test("the date matcher itself", () => {
  expect(lateDates("2026-10-27 and 2026-09-01, Oct 27 2026")).toEqual([]);
  expect(lateDates("due 2026-10-28")).toEqual(["2026-10-28"]);
  expect(lateDates("3 Nov 2026 and Dec 5")).toHaveLength(3);
  expect(lateDates("1 Jan 2027")).not.toEqual([]);
  expect(lateDates("Novel, Decide, 28 items")).toEqual([]);
});

test("no Insights route shows a date after the demo day",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/#/insights/website");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    for (const r of ROUTES) {
      await go(page, `#/insights/${r}`);
      await check(page, r);
    }
  });

test("nor after Run now, connecting TikTok and example alert rules",
  async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/#/insights/schedules");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    for (let i = 0; i < 8; i++) {
      const run = page.getByRole("button", { name: /^Run now/ }).first();
      if (!(await run.isVisible()) || !(await run.isEnabled())) break;
      await run.click();
      await check(page, `schedules after run ${i + 1}`);
    }
    await go(page, "#/insights/social/connect/tiktok");
    await page.getByRole("button", { name: "Connect", exact: true })
      .click();
    await check(page, "after connecting TikTok");
    for (const r of ["social", "social/tiktok", "schedules", "alerts",
      "analysis/compare", "website"]) {
      await go(page, `#/insights/${r}`);
      await check(page, `${r} after actions`);
    }
    await go(page, "#/insights/alerts");
    const ex = page.getByRole("button", { name: "Add example rules" });
    if (await ex.isVisible()) await ex.click();
    await check(page, "alerts with example rules");
    // The bell: only the Insights rows (other modules have their own).
    await page.getByRole("button", { name: /Notifications/ }).first()
      .click();
    const rows = await page.locator("li:has(a[href*='insights'])")
      .allInnerTexts();
    expect(rows.length).toBeGreaterThan(0);
    expect(lateDates(rows.join("\n")), "bell").toEqual([]);
  });
