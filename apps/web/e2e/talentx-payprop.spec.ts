import { expect, test, type Page } from "@playwright/test";

/**
 * Pay proposals (talent extra payprop, on by default): HR prepares,
 * the General manager signs off, HR books; amounts mask; Arabic draws;
 * the manager has none of it.
 */
async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
}

/**
 * Hide amounts: the top bar on a desktop; on a phone it is in the
 * avatar menu (a checkbox item, which stays open until Escape).
 */
async function hideAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts/ }).first()
      .click();
    return;
  }
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ })
    .click();
  await page.keyboard.press("Escape");
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};

test("HR prepares, the GM signs off, HR books; pay is untouched",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/talent-payprop/proposals");
    await expect(page.getByRole("heading", { name: "Pay proposals" }))
      .toBeVisible();
    await page.getByRole("button", { name: /How it is worked out/ })
      .first().click();
    const drawer = page.getByRole("dialog");
    await expect(drawer.getByText("Increase: basic times percent"))
      .toBeVisible();
    await drawer.getByRole("button", { name: "Save the proposal" }).click();
    await expect(drawer.getByText("Prepared by HR").first()).toBeVisible();
    await drawer.getByRole("button", { name: "Send for sign-off" }).click();
    await page.keyboard.press("Escape");
    await asRole(page, /General/);
    await go(page, "#/talent-payprop/proposals");
    await page.getByRole("button", { name: /How it is worked out/ })
      .first().click();
    await page.getByRole("dialog").getByRole("button",
      { name: "Sign off" }).click();
    await expect(page.getByRole("dialog").getByText("Signed off").first())
      .toBeVisible();
    await page.keyboard.press("Escape");
    await asRole(page, /HR/);
    await go(page, "#/talent-payprop/proposals");
    await page.getByRole("button", { name: /How it is worked out/ })
      .first().click();
    await page.getByRole("dialog").getByRole("button",
      { name: "Book as a revision proposal" }).click();
    await expect(page.getByRole("link",
      { name: "Open the revision screens" })).toBeVisible();
  });

test("the table and the report open; Hide amounts masks", async ({ page },
  info) => {
  const phone = info.project.name === "phone";
  await page.goto("/");
  await go(page, "#/talent-payprop/table");
  await expect(page.getByRole("heading",
    { name: "Rating-to-percent table" })).toBeVisible();
  await go(page, "#/talent-payprop/proposals");
  await hideAmounts(page, phone);
  await expect(page.getByText("••••••").first()).toBeVisible();
  await go(page, "#/talent-payprop/report");
  await expect(page.getByRole("heading",
    { name: "Pay proposal report" })).toBeVisible();
});

test("the manager sees none of it, and Arabic draws", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("prefs",
    JSON.stringify({ lang: "ar", theme: "light" })));
  await page.goto("/");
  await go(page, "#/talent-payprop/proposals");
  await expect(page.getByRole("heading", { name: "مقترحات الأجر" }))
    .toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await asRole(page, /مدير الفريق|Team manager/);
  await go(page, "#/talent-payprop/proposals");
  await expect(page.getByRole("heading", { name: "مقترحات الأجر" }))
    .toHaveCount(0);
});
