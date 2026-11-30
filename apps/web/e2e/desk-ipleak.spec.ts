import { expect, test, type Page } from "@playwright/test";

/**
 * The leaver checklist for company information (LEDGER 24h): HR sees a
 * leaver's steps on the company's own systems, marks one done with its
 * date, opens the working of the dates and books the handover task.
 * Nothing reads a personal account. Runs on desktop and on the phone.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("leaver checklist: steps, a mark, the dates, a handover", async ({
  page }) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await go(page, "#/desk/ip-leak");
  await expect(page.getByRole("heading", { level: 1,
    name: "Leaver checklist for company information" })).toBeVisible();
  await expect(page.getByText(/Nothing here reads a personal account/))
    .toBeVisible();
  await expect(page.getByText("James Whitfield").first()).toBeVisible();
  await page.getByRole("button",
    { name: "Mark done: Close access to Remote access (VPN)" }).click();
  await expect(page.getByText("Marked done.")).toBeVisible();
  await expect(page.getByText("Done 27 October 2026")).toBeVisible();
  await page.getByRole("button",
    { name: "Why these dates for James Whitfield" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Close access: 15 October 2026 + 0 days = 15 October 2026");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Book the handover task" }).click();
  await expect(page.getByText("Handover task booked.")).toBeVisible();
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > innerWidth);
  expect(wide).toBe(false);
  expect(errors).toEqual([]);
});
