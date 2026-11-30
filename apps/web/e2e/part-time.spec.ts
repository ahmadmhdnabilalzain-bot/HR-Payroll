import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Part-time workers (contract hours, leave and gratuity previews)
 * and the probation check. State lives in the page (a reload starts
 * the story again), so pages are opened by hash.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

/** Hrefs of the first people on the list. */
async function firstPeople(page: Page, n: number): Promise<string[]> {
  await go(page, "#/parttime");
  await expect(heading(page, "Part-time workers")).toBeVisible();
  return page.locator("[data-people] th a").evaluateAll((as, k) =>
    as.slice(0, k).map((a) => a.getAttribute("href") ?? ""), n);
}

test("part-time: the week, one person's hours, a preview with no " +
  "apply button, the explain drawer", async ({ page }) => {
  await page.goto("/");
  const people = await firstPeople(page, 15);
  await expect(page.getByText(/Full-time week not set/)).toBeVisible();
  await expect(page.locator("[data-people] tbody tr").first())
    .toContainText("Full-time (no hours set)");
  await page.getByLabel("Full-time week, hours").fill("0");
  await page.getByRole("button", { name: "Save the full-time week" })
    .click();
  await expect(page.getByRole("alert")).toContainText("above 0");
  await page.getByLabel("Full-time week, hours").fill("40");
  await page.getByRole("button", { name: "Save the full-time week" })
    .click();
  await expect(page.locator("[data-week]")).toContainText("40 hours");

  let paid = false;
  for (const href of people) {
    await go(page, href);
    await page.getByLabel("Contract hours a week").fill("45");
    await page.getByRole("button", { name: "Save the hours" }).click();
    await expect(page.getByRole("alert")).toContainText("under the " +
      "full-time week");
    await page.getByLabel("Contract hours a week").fill("20");
    await page.getByRole("button", { name: "Save the hours" }).click();
    await expect(page.locator("[data-leave]")).toContainText(
      "working days a year");
    await expect(page.getByText(/Preview only; the company's leave/)
      .first()).toBeVisible();
    await expect(page.getByRole("button", { name: /apply to leave/i }))
      .toHaveCount(0);
    if (findMoney(await page.locator("[data-grat]").innerText())
      .length > 0) {
      paid = true;
      await page.getByRole("button", { name: /^Explain: Gratuity/ })
        .click();
      const d = page.getByRole("dialog");
      await expect(d).toContainText("as we read ER Art 30(1)");
      await page.keyboard.press("Escape");
      break;
    }
  }
  expect(paid).toBe(true);
  await page.getByRole("button", { name: /^Explain: Annual leave/ })
    .click();
  await expect(page.getByRole("dialog")).toContainText("five working days");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Clear (full-time)" }).click();
  await expect(page.getByText(/No contract hours set/)).toBeVisible();
});

test("probation check: lists, refuses a second one, records another " +
  "employer with a note, voids with a reason", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/parttime/probation");
  await expect(heading(page, "Probation check")).toBeVisible();
  const row = page.locator("[data-probation] tbody tr").first();
  await expect(row).toBeVisible();
  const id = await row.getAttribute("data-person");
  await page.locator("label", { hasText: /^Person/ }).locator("select")
    .selectOption(id ?? "");
  await page.getByLabel("Start date").fill("2026-10-01");
  await page.getByRole("button", { name: "Record the probation" }).click();
  await expect(page.getByRole("alert")).toContainText("Art 9(2)");
  await expect(page.getByRole("alert")).toContainText("As we read it");
  await expect(page.locator("[data-record]")).toHaveCount(0);
  await page.getByLabel(/^Different employer/).check();
  await page.getByRole("button", { name: "Record the probation" }).click();
  await expect(page.getByRole("alert")).toContainText("note");
  await page.getByLabel(/^Note/).fill("Sister company");
  await page.getByRole("button", { name: "Record the probation" }).click();
  await expect(page.locator("[data-record]")).toHaveCount(1);
  await page.getByRole("button", { name: "Void", exact: true }).click();
  await page.getByRole("button", { name: "Void this record" }).click();
  await expect(page.getByText("Add a reason.")).toBeVisible();
  await page.getByLabel("Reason for voiding").fill("Entered twice");
  await page.getByRole("button", { name: "Void this record" }).click();
  await expect(page.locator("[data-voided='yes']")).toHaveCount(1);
  await row.getByRole("button", { name: /^Explain: / }).click();
  await expect(page.getByRole("dialog")).toContainText("Art 9(2)");
  await page.keyboard.press("Escape");
  await row.getByRole("link", { name: /^Open: / }).click();
  await expect(page.getByRole("heading", { level: 1 }))
    .toContainText("Part-time: ");
});

test("no dead link: every person link opens a person page", async (
  { page }) => {
  await page.goto("/");
  const people = await firstPeople(page, 3);
  for (const href of people) {
    await go(page, href);
    await expect(page.getByRole("heading", { level: 1 }))
      .toContainText("Part-time: ");
  }
  for (const hash of ["#/parttime", people[0] ?? "",
    "#/parttime/probation"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement
      .scrollWidth <= window.innerWidth), hash).toBe(true);
  }
  await go(page, "#/parttime/person/nobody");
  await expect(page.locator("[data-preview]")).toHaveCount(0);
});

test("every page masks amounts while Hide amounts is on", async (
  { page }, info) => {
  test.skip(info.project.name === "phone", "Hide amounts: top bar");
  await page.goto("/");
  const people = await firstPeople(page, 15);
  await page.getByLabel("Full-time week, hours").fill("40");
  await page.getByRole("button", { name: "Save the full-time week" })
    .click();
  let target = "";
  for (const href of people) {
    await go(page, href);
    await page.getByLabel("Contract hours a week").fill("20");
    await page.getByRole("button", { name: "Save the hours" }).click();
    if (findMoney(await page.locator("[data-grat]").innerText())
      .length > 0) {
      target = href;
      break;
    }
  }
  expect(target).not.toBe("");
  await page.getByRole("button", { name: "Hide amounts" }).click();
  for (const hash of ["#/parttime", target, "#/parttime/probation"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const texts = await page.evaluate(() => [document.body.innerText,
      ...[...document.querySelectorAll("input, select")].map((e) =>
        (e as HTMLInputElement).value),
      ...[...document.querySelectorAll("[placeholder], [aria-label]")]
        .map((e) => `${e.getAttribute("placeholder") ?? ""} ${
          e.getAttribute("aria-label") ?? ""}`)]);
    expect(texts.flatMap((x) => findMoney(x)), hash).toEqual([]);
  }
});
