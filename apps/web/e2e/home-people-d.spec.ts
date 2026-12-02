import { expect, test } from "@playwright/test";

/**
 * Design D (workstream 3): the HR Home reads as one decision, a
 * five-step spine, four facts and the decision lists; the rest of Home
 * stays one disclosure away. People is a list beside a record, stepped
 * with J and K, with the history of the record one key away.
 */
test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(({ page: _ }, info) => {
  test.skip(info.project.name === "phone", "laptop layout");
});

test("home: spine in five words, four facts, All priorities opens the rest",
  async ({ page }) => {
    await page.goto("/#/home");
    const spine = page.getByRole("list", { name: "Pay run progress" });
    for (const w of ["Check", "Review", "Sign off", "File", "Paid"]) {
      await expect(spine.getByText(w, { exact: true })).toBeVisible();
    }
    // Two held payments: Review is the current step, and says so.
    await expect(spine.getByText("Fix 2")).toBeVisible();
    const facts = page.getByRole("list", { name: "Key facts" });
    await expect(facts.getByRole("link")).toHaveCount(4);
    // "All N priorities" opens the Priorities page: the decisions first,
    // then every Home priority, each list counted by its own rows.
    await page.getByRole("link", { name: /^All \d+ priorities$/ }).click();
    await expect(page).toHaveURL(/#\/home\/priorities$/);
    const all = page.getByRole("region", { name: "All priorities" });
    await expect(all).toBeVisible();
    await expect(all.getByRole("listitem")).toHaveCount(13);
    const dec = page.getByRole("region", { name: "Waiting for a decision" });
    await expect(dec.getByRole("listitem")).toHaveCount(4);
  });

test("home: hide amounts masks the held-pay fact", async ({ page }) => {
  await page.goto("/#/home");
  // The tile: its label is the link, the figure sits beside it.
  const held = page.getByRole("list", { name: "Key facts" })
    .getByRole("listitem").filter({ has: page.getByRole("link",
      { name: "Held pay" }) });
  await expect(held).toContainText("25,300");
  await page.getByRole("button", { name: "Hide amounts" }).click();
  await expect(held).not.toContainText("25,300");
});

test("people: J and K step the list, H opens the history", async ({ page }) => {
  await page.goto("/#/people");
  const rows = page.getByRole("listbox").getByRole("option");
  await expect(rows.first()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("j");
  await expect(rows.nth(1)).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("k");
  await expect(rows.first()).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("h");
  await expect(page.getByRole("dialog", { name: "History of this record" }))
    .toBeVisible();
});
