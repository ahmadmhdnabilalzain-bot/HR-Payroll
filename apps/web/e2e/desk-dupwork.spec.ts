import { expect, test, type Page } from "@playwright/test";

/** Duplicate-work radar: pairs to look at, the arithmetic, a booked talk. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("the radar lists pairs, explains one and books a talk", async ({
  page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await go(page, "#/desk/dup-work");
  await expect(page.getByRole("heading", { level: 1,
    name: "Duplicate-work radar" })).toBeVisible();
  await expect(page.getByText(/^Demo adapter:/).first()).toBeVisible();
  const list = page.getByRole("list", { name: "Pairs to look at" });
  await expect(list.getByRole("listitem")).toHaveCount(2);
  await expect(list).toContainText("Overlap 67%: 4 shared of 6 words");
  await page.getByRole("button", { name: /^Why this figure: IT and Legal/ })
    .click();
  const dlg = page.getByRole("dialog");
  await expect(dlg).toContainText("4 / 6 = 67%");
  await expect(dlg).toContainText("set by your company");
  await dlg.getByRole("button", { name: /Close/ }).click();
  await page.getByRole("button", { name: "Book a talk" }).first().click();
  await expect(page.getByText("Talk booked as a task.")).toBeVisible();
  await page.getByRole("button", { name: "Not a duplicate" }).first()
    .click();
  await expect(page.getByText("Marked not a duplicate.")).toBeVisible();
  await expect(page.getByText("Nothing to look at").first()).toBeVisible();
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(wide).toBe(false);
  expect(errors).toEqual([]);
});
