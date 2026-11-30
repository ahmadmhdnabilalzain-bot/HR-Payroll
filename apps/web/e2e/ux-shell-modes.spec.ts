import { expect, test, type Page } from "@playwright/test";

/**
 * Shell modes (LEDGER 24n; UI program U18, U21, U29): the focus tunnel
 * for the pay run and settlements, the natural-language undo history
 * with batch roll back, and the floating context pill. Runs on the
 * desktop and the phone project.
 */
async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
}

const html = (page: Page) => page.locator("html");

async function ready(page: Page): Promise<void> {
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
}

async function openMenu(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
}

test("focus tunnel: fold, keep amounts and language, Esc, remembered",
  async ({ page }, info) => {
    await page.goto("/#/pay-run");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
    const enter = page.getByTestId("focus-enter");
    await expect(enter).toBeVisible();
    expect((await enter.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await enter.click();
    await expect(html(page)).toHaveAttribute("data-focus", "on");
    // The rail, the phone bar, the tabs and the top bar's tools fold.
    await expect(page.locator("[data-vt='rail']")).toBeHidden();
    await expect(page.locator("[data-vt='phone']")).toBeHidden();
    await expect(page.locator("[data-vt='bar'] input, [data-command]"))
      .toBeHidden();
    // The page header, Hide amounts and the language stay.
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    const bar = page.getByTestId("focus-bar");
    await expect(bar.getByRole("button", { name: /Hide amounts/ }))
      .toBeVisible();
    await expect(bar.getByRole("button", { name: /Switch language/ }))
      .toBeVisible();
    await expect(page.getByTestId("focus-leave")).toBeFocused();
    // Hide amounts still masks from inside the tunnel.
    await bar.getByRole("button", { name: /Hide amounts/ }).click();
    await expect(bar.getByRole("button", { name: /Show amounts/ }))
      .toBeVisible();
    await bar.getByRole("button", { name: /Show amounts/ }).click();
    // It is remembered: away and back, still folded; Home is not.
    await go(page, "#/home");
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
    await go(page, "#/pay-run");
    await expect(html(page)).toHaveAttribute("data-focus", "on");
    // Esc leaves, and the choice is kept.
    await page.keyboard.press("Escape");
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
    await expect(page.getByTestId("focus-enter")).toBeFocused();
    await page.reload();
    await ready(page);
    await expect(page.getByTestId("focus-enter")).toBeVisible();
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
    // The shortcut turns it on, and the visible exit turns it off.
    await page.keyboard.press("Alt+Shift+KeyF");
    await expect(html(page)).toHaveAttribute("data-focus", "on");
    await page.getByTestId("focus-leave").click();
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
    expect(info.project.name).toMatch(/desktop|phone/);
  });

test("focus tunnel also folds final settlements, not other pages",
  async ({ page }) => {
    await go(page, "#/home");
    await page.goto("/#/pay-run/settlements");
    await expect(page.getByTestId("focus-enter")).toBeVisible();
    await page.getByTestId("focus-enter").click();
    await expect(html(page)).toHaveAttribute("data-focus", "on");
    await go(page, "#/people");
    await expect(page.getByTestId("focus-enter")).toHaveCount(0);
    await expect(page.getByTestId("focus-bar")).toHaveCount(0);
    await expect(html(page)).not.toHaveAttribute("data-focus", "on");
  });

test("focus tunnel has no motion that can hide content",
  async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#/pay-run");
    await page.getByTestId("focus-enter").click();
    const bar = page.getByTestId("focus-bar");
    await expect(bar).toBeVisible();
    expect(await bar.evaluate((el) =>
      getComputedStyle(el).animationName)).toBe("none");
  });

test("undo history: plain sentences, select two, confirm, roll back",
  async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto("/#/pay-run/fix");
    const enter = page.getByRole("button", { name: "Enter IBAN" });
    await expect(enter.first()).toBeVisible();
    const before = await enter.count();
    expect(before).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < 2; i++) {
      await enter.first().click();
      await page.getByRole("button", { name: "Fill from bank letter" })
        .click();
      await page.getByRole("button", { name: "Save and check" }).click();
    }
    await expect(enter).toHaveCount(before - 2);
    // From the person menu.
    await openMenu(page);
    await page.getByRole("menuitem", { name: "Undo history" }).click();
    const drawer = page.getByRole("dialog", { name: "Undo history" });
    await expect(drawer).toBeVisible();
    const rows = drawer.getByRole("checkbox");
    await expect(rows).toHaveCount(2);
    await expect(drawer).toContainText(/You saved a bank account for/);
    await expect(drawer).toContainText(/just now|min ago/);
    const roll = drawer.getByRole("button", { name: /Roll back selected/ });
    await expect(roll).toBeDisabled();
    await rows.nth(0).check();
    await rows.nth(1).check();
    await roll.click();
    // The confirm step: nothing is undone until it is accepted.
    await expect(drawer.getByText("Roll back 2 steps?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Keep them" }))
      .toBeVisible();
    await drawer.getByRole("button", { name: "Roll back", exact: true })
      .click();
    await expect(drawer.getByRole("status")).toContainText(
      "Rolled back 2 of 2.");
    await expect(drawer.getByText("Already undone")).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(enter).toHaveCount(before);
    // Each roll back and the batch are in the audit trail.
    await go(page, "#/reports/audit");
    await expect(page.getByText(/cleared the bank account for/).first())
      .toBeVisible();
    await expect(page.getByText(/rolled back 2 steps as a batch/)
      .first()).toBeVisible();
  });

test("undo history: empty at first, and the palette opens it",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "keyboard palette, desktop");
    await page.goto("/#/home");
    await ready(page);
    await page.keyboard.press("Control+k");
    await page.keyboard.type("undo history");
    await page.keyboard.press("Enter");
    const drawer = page.getByRole("dialog", { name: "Undo history" });
    await expect(drawer).toBeVisible();
    await expect(drawer).toContainText("Nothing to undo yet");
    await expect(drawer).toContainText("Rule:");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Alt+Shift+KeyU");
    await expect(drawer).toBeVisible();
  });

test("context pill: page, three steps with their rule, dismiss, return",
  async ({ page }, info) => {
    await page.goto("/#/home");
    await ready(page);
    const fab = page.getByRole("button", { name: "Suggested next steps" });
    await expect(fab).toBeVisible();
    const box = (await fab.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    if (info.project.name === "phone") {
      // Never over the bottom bar.
      const tabs = (await page.locator("[data-vt='phone']").boundingBox())!;
      expect(box.y + box.height).toBeLessThanOrEqual(tabs.y);
    }
    await fab.click();
    const card = page.getByRole("region", { name: "Suggested next steps" });
    await expect(card).toContainText("You are on: Home");
    const links = card.getByRole("link");
    expect(await links.count()).toBeGreaterThan(0);
    expect(await links.count()).toBeLessThanOrEqual(3);
    await expect(links.first()).toBeFocused();
    await expect(card).toContainText("Why this: On Home");
    await expect(card).toContainText("Not a prediction");
    for (const l of await links.all()) {
      expect((await l.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    // Esc closes it and keeps the place.
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);
    await expect(fab).toBeFocused();
    // The shortcut opens it, a suggestion opens its page.
    await page.keyboard.press("Alt+Shift+KeyP");
    await expect(card).toBeVisible();
    await links.first().click();
    await expect(card).toHaveCount(0);
    // Print hides it.
    await page.emulateMedia({ media: "print" });
    await expect(fab).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    // Dismiss, then bring it back by the shortcut.
    await fab.click();
    await page.getByTestId("pill-dismiss").click();
    await expect(fab).toHaveCount(0);
    await page.reload();
    await ready(page);
    await expect(fab).toHaveCount(0);
    await page.keyboard.press("Alt+Shift+KeyP");
    await expect(page.getByRole("region", { name: "Suggested next steps" }))
      .toBeVisible();
  });

test("context pill is hidden inside the focus tunnel",
  async ({ page }) => {
    await page.goto("/#/pay-run");
    const fab = page.getByRole("button", { name: "Suggested next steps" });
    await expect(fab).toBeVisible();
    await page.getByTestId("focus-enter").click();
    await expect(fab).toBeHidden();
    await page.getByTestId("focus-leave").click();
    await expect(fab).toBeVisible();
  });
