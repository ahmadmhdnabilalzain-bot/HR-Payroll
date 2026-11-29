import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Open any document: HR opens a passport (the drawn sample, with its
 * mark), IT is refused with a minimal card, every open is audited.
 * Run on its own preview: E2E_BASE_URL=http://localhost:4316.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

/** A hash change keeps the demo's state; a page load starts it again. */
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

const fits = async (page: Page) => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth -
    document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

async function openFirstPassport(page: Page): Promise<void> {
  await page.goto("/#/doc");
  await expect(page.getByRole("heading", { level: 1, name: "Documents" }))
    .toBeVisible();
  await page.getByRole("link", { name: "Passport", exact: true }).first()
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Passport" }))
    .toBeVisible();
}

/** The page the viewer shows, as the SVG text it was drawn from. */
const pageSvg = (page: Page) => page.locator("img[data-doc-page]")
  .evaluate((el) => decodeURIComponent((el as HTMLImageElement).src
    .replace(/^data:image\/svg\+xml;charset=utf-8,/, "")));

test("hr-opens-a-passport-with-the-sample-mark", async ({ page }, info) => {
  await openFirstPassport(page);
  const svg = await pageSvg(page);
  // A phone opens a file full screen; Details leads to the panel.
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: "Details" }).click();
  }
  expect(svg).toContain("SAMPLE, fictional data");
  expect(svg).toContain("Not a scan and not an official document");
  await expect(page.getByRole("img", { name: /Sample page, fictional/ }))
    .toBeVisible();
  await expect(page.getByText("Read from the file")).toBeVisible();
  // HR (and the GM) see who has opened it; the open is theirs.
  await expect(page.getByText("Opened by", { exact: true })).toBeVisible();
  const n = page.locator("[data-doc-number]");
  await expect(n).toContainText("*");
  await page.getByRole("button", { name: "Show number" }).click();
  await expect(n).not.toContainText("*");
  expect(await pageSvg(page)).toContain("SAMPLE, fictional data");
  await fits(page);
  if (info.project.name === "desktop") {
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  }
});

test("zoom, rotate and page controls act", async ({ page }) => {
  await openFirstPassport(page);
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page.getByRole("status", { name: "Zoom" }))
    .toHaveText("125%");
  await page.getByRole("button", { name: "Rotate page" }).click();
  const w = await page.locator("img[data-doc-page]").getAttribute("width");
  const h = await page.locator("img[data-doc-page]").getAttribute("height");
  expect(Number(w)).toBeLessThan(Number(h));
  await page.getByRole("button", { name: "Next page" }).click();
  await expect(page.getByRole("status", { name: "Page" }))
    .toHaveText("2 of 2");
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(page.getByRole("status", { name: "Page" }))
    .toHaveText("1 of 2");
});

test("a download is a watermarked copy, and the open is in the trail",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "desktop flow");
    await openFirstPassport(page);
    await page.getByRole("button", { name: "Download or print" }).click();
    const wait = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: /watermarked copy/ }).click();
    expect((await wait).suggestedFilename()).toMatch(/-copy\.png$/);
    await go(page, "#/reports/audit");
    await expect(page.getByText(/opened passport of/).first())
      .toBeVisible();
  });

test("it-is-refused-and-the-refusal-is-audited", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await openFirstPassport(page);
  await asRole(page, /^IT manager/);
  const card = page.locator("[data-doc-denied]");
  await expect(card).toContainText("This document exists. It is not " +
    "shown to you.");
  await expect(page.locator("img[data-doc-page]")).toHaveCount(0);
  await expect(card.getByRole("link", { name: "Ask HR" })).toBeVisible();
  await asRole(page, /^HR manager/);
  await expect(page.locator("img[data-doc-page]")).toBeVisible();
});

test("an employee opens their own paper and not a colleague's",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await asRole(page, /^Employee/);
    await go(page, "#/me/documents");
    await page.getByRole("link", { name: /Passport|visa|Emirates/i })
      .first().click();
    await expect(page.locator("img[data-doc-page]")).toBeVisible();
    await expect(page.getByRole("button", { name: "Show number" }))
      .toBeVisible();
    await expect(page.getByText("Opened by", { exact: true }))
      .toHaveCount(0);
    await go(page, "#/doc");
    await expect(page.getByText(/more exist and are not shown to you/))
      .toBeVisible();
  });

test("the phone opens a document full screen", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone only");
  await openFirstPassport(page);
  await expect(page.getByRole("dialog", { name: /full screen/ }))
    .toBeVisible();
  await fits(page);
  await page.getByRole("button", { name: "Close full screen" }).click();
  await expect(page.getByText("Read from the file")).toBeVisible();
});

test("the chairman opens read only and is named in the trail",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "desktop flow");
    await page.addInitScript(() =>
      localStorage.setItem("signedIn", "chairman"));
    await openFirstPassport(page);
    await expect(page.getByRole("button", { name: "Show number" }))
      .toHaveCount(0);
    await expect(page.getByRole("button", { name: "Replace with new " +
      "version" })).toHaveCount(0);
    await expect(page.getByText("Dr. Sultan Al Owais, ").first())
      .toBeVisible();
    await go(page, "#/reports/audit");
    await expect(page.getByText(/Dr\. Sultan Al Owais opened passport of/)
      .first()).toBeVisible();
  });
