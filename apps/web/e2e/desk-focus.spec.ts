import { expect, test, type Page } from "@playwright/test";

/** Calendar focus: meetings cutting focus time, the arithmetic, a task. */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("focus: meetings that cut focus time, why, a suggestion booked",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("/");
    await go(page, "#/desk/focus");
    await expect(page.getByRole("heading", { level: 1,
      name: "Calendar focus" })).toBeVisible();
    await expect(page.getByText(/^Demo adapter:/).first()).toBeVisible();
    const list = page.getByRole("list",
      { name: "Meetings to consider moving" });
    await expect(list.getByRole("listitem")).toHaveCount(4);
    await page.getByRole("button", { name:
      "Why this figure: Focus minutes cut" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("30 + 30 + 45 + 30 = 135 minutes");
    await dlg.getByRole("button", { name: /Close/ }).click();
    await list.getByRole("button", { name:
      "Ask the organiser to consider moving it" }).first().click();
    await expect(page.getByText("Task booked for the organiser."))
      .toBeVisible();
    await page.getByRole("button", { name: "Add focus block" }).click();
    await expect(page.getByText("Focus block added.")).toBeVisible();
    const wide = await page.evaluate(() =>
      document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(wide).toBe(false);
    expect(errors).toEqual([]);
  });
