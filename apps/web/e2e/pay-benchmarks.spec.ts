import { expect, test, type Page } from "@playwright/test";

/**
 * Pay benchmarks: the client's own survey bands. With nothing imported
 * the page shows no figure; a bad paste lists every fault and saves
 * nothing; the sample file loads by one click and says it is not market
 * data; Hide amounts masks the bands, the compa-ratio and the position;
 * and only HR and the General manager can open the pages (the IT
 * manager, a line manager and an employee cannot). UNRUN when written:
 * the controller runs it with the intel shard.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

const HEAD = "grade,job family,min,mid,max,source label,survey date\n";

test("no survey, no figure; the sample loads and is labelled",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/benchmarks");
    await expect(h1(page, "Pay benchmarks")).toBeVisible();
    await expect(page.getByText("Import your own survey to see bands")
      .first()).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await go(page, "#/benchmarks/people");
    await expect(page.getByText("Import your own survey to see bands")
      .first()).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await page.getByRole("button", { name: "Load the sample file" }).click();
    await expect(page.getByText("Sample data for the demo, not market data")
      .first()).toBeVisible();
    await expect(page.getByRole("table").first()).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Compa-ratio" }))
      .toBeVisible();
  });

test("a bad paste lists every fault with its line and saves nothing",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/benchmarks/import");
    const paste = page.getByLabel(/Paste the survey/);
    await paste.fill(HEAD + "99,All,1,2,3,Ours,2026-09-30\n" +
      "5,All,300,200,100,Ours,2026-09-30");
    await page.getByRole("button", { name: "Check the paste" }).click();
    await expect(page.getByRole("alert")).toContainText("2 faults found");
    await expect(page.getByRole("alert")).toContainText("Line 2:");
    await expect(page.getByRole("alert")).toContainText("Line 3:");
    await expect(page.getByRole("button", { name: /Save and/ }))
      .toHaveCount(0);
    await go(page, "#/benchmarks");
    await expect(page.getByText("Import your own survey to see bands")
      .first()).toBeVisible();
  });

test("a clean paste shows a preview first, then saves",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/");
    await go(page, "#/benchmarks/import");
    await page.getByLabel(/Paste the survey/).fill(HEAD +
      '5,All,"13,000","15,800","18,600",Our own survey,2026-09-30');
    await page.getByRole("button", { name: "Check the paste" }).click();
    await expect(page.getByRole("heading",
      { name: "Preview before saving" })).toBeVisible();
    await page.getByRole("button", { name: "Save and replace" }).click();
    await go(page, "#/benchmarks");
    await expect(page.getByText("Our own survey").first()).toBeVisible();
    await expect(page.getByText("Bands imported: 1.")).toBeVisible();
  });

test("Hide amounts masks the bands, the compa-ratio and the position",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
    await page.goto("/");
    await go(page, "#/benchmarks/people");
    await page.getByRole("button", { name: "Load the sample file" }).click();
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toContainText(/\d\.\d\d/);
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    const body = page.locator("tbody");
    await expect(body).not.toContainText(/\d\.\d\d/);
    await expect(body).not.toContainText(/\d{1,3},\d{3}/);
    await expect(body).toContainText("••••");
    await go(page, "#/benchmarks/gaps");
    await expect(page.locator("tbody")).not.toContainText(/\d\.\d points/);
  });

test("the gap check explains its figure", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/benchmarks/gaps");
  await page.getByRole("button", { name: "Load the sample file" }).click();
  await expect(h1(page, "Pay gaps against your bands")).toBeVisible();
  await page.locator("tbody button").first().click();
  await expect(page.getByRole("dialog")).toContainText("Pay gap against " +
    "your bands");
});

test("only HR and the General manager open it", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/");
  await go(page, "#/benchmarks");
  await expect(h1(page, "Pay benchmarks")).toBeVisible();
  await asRole(page, /General manager/);
  await go(page, "#/benchmarks");
  await expect(h1(page, "Pay benchmarks")).toBeVisible();
  for (const who of [/IT manager/, /Team manager/, /Employee/]) {
    await asRole(page, who);
    for (const p of ["", "/people", "/gaps", "/import"]) {
      await go(page, `#/benchmarks${p}`);
      await expect(h1(page, /This page is for HR|Not available/))
        .toBeVisible();
    }
  }
});
