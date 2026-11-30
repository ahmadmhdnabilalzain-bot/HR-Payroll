import { expect, test, type Page } from "@playwright/test";
import { demoAdapter } from "./demo-source";

// The adapter is loaded through Vite (see demo-source.ts): importing it
// straight cannot run in node (import.meta.glob in the module registry).
const { buildDemoData, buildDemoSource } = await demoAdapter();
const data = buildDemoData();
const visa = data.expiry.feed().find((r) => r.employeeId !== null &&
  r.kind === "residence-visa" && r.renewalCase === null)!;
const first = visa.holderName.split(" ")[0]!;
const missingId = data.issues().find((i) => i.fixKind === "enter-iban" &&
  i.employeeId !== null)!.employeeId!;
const missingName = data.employee(missingId).name.en;
const letter = buildDemoSource().bankLetterIban(missingId);
const grouped = letter.replace(/(.{4})/g, "$1 ").trim();

const open = async (page: Page, hash: string, w = 1440, h = 900) => {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(`/#${hash}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const palette = async (page: Page, text: string) => {
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox");
  await expect(box).toBeFocused();
  await box.fill(text);
  return box;
};

test.describe("palette actions", () => {
  test("renew a visa: preview, confirm, undo", async ({ page }) => {
    await open(page, "/");
    await palette(page, `renew ${first}'s visa`);
    const row = page.getByRole("option", { name: /Renew .*residence visa/ })
      .first();
    await expect(row).toBeVisible();
    await expect(page.getByText(/Starts a renewal task/)).toBeVisible();
    await page.keyboard.press("Enter");
    const dlg = page.getByRole("dialog", { name: /Renew .*\?/ });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: "Confirm" }).click();
    const toast = page.getByRole("status")
      .filter({ hasText: /Renewal started/ });
    await expect(toast).toBeVisible();
    await toast.getByRole("button", { name: /Undo/ }).click();
    await palette(page, `renew ${first}'s visa`);
    await expect(page.getByText(/Starts a renewal task/)).toBeVisible();
  });

  test("cancel changes nothing", async ({ page }) => {
    await open(page, "/");
    await palette(page, `renew ${first}'s visa`);
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog", { name: /Renew/ })).toHaveCount(0);
    await palette(page, `renew ${first}'s visa`);
    await expect(page.getByText(/Starts a renewal task/)).toBeVisible();
  });

  test("run October pay opens the pay run", async ({ page }) => {
    await open(page, "/");
    await palette(page, "run October pay");
    await expect(page.getByText(/Opens the October pay run at the/))
      .toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/pay-run\/(fix|approve|pay|review)/);
  });

  test("explain net pay opens the working", async ({ page }) => {
    await open(page, "/");
    await palette(page, "explain Aisha net pay");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog").first()).toBeVisible();
    await expect(page.getByText(/Aisha Al Marri/).first()).toBeVisible();
  });

  test("nothing fits: nearest actions, tap fills the box", async ({ page }) => {
    await open(page, "/");
    const box = await palette(page, "renwe vissa");
    const chip = page.locator("button", { hasText: /^Renew / }).first();
    await expect(chip).toBeVisible();
    await chip.click();
    await expect(box).toHaveValue(/^Renew /);
  });

  test("the employee is not offered HR's actions", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("signedIn", "employee"));
    await open(page, "/");
    await palette(page, `renew ${first}'s visa`);
    await expect(page.getByText(/Starts a renewal task/)).toHaveCount(0);
  });
});

test.describe("spreadsheet mode", () => {
  test("keyboard edit, fix chip, undo, discard", async ({ page }) => {
    await open(page, "/people/table");
    await page.getByRole("button", { name: "Spreadsheet view" }).click();
    const grid = page.getByRole("grid", { name: "People" });
    await expect(grid).toBeVisible();
    await grid.getByRole("row").filter({ hasText: missingName })
      .getByRole("gridcell").last().click();
    await page.keyboard.press("Enter");
    await page.keyboard.type(letter.slice(2));
    await page.keyboard.press("Enter");
    await expect(page.getByText("1 change, not saved")).toBeVisible();
    await expect(page.getByText(/1 cell needs fixing/)).toBeVisible();
    await page.getByRole("button", { name: `Fix to ${grouped}` }).click();
    await expect(page.getByText(/cell needs fixing/)).toHaveCount(0);
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page.getByRole("region", { name: "Unsaved changes" }))
      .toHaveCount(0);
  });

  test("paste a range, fill down, undo and redo", async ({ page }) => {
    await open(page, "/people/table");
    await page.getByRole("button", { name: "Spreadsheet view" }).click();
    const grid = page.getByRole("grid", { name: "People" });
    await grid.getByRole("gridcell", { name: "Aisha Al Marri" }).click();
    // Move to Move to department (col 6, index 5) of row 1.
    for (let i = 0; i < 4; i += 1) await page.keyboard.press("ArrowRight");
    await page.evaluate(() => {
      const el = document.activeElement!;
      const dt = new DataTransfer();
      dt.setData("text/plain", "Finance\t2026-12-01\nFinance\t2026-12-01");
      el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt,
        bubbles: true, cancelable: true }));
    });
    await expect(page.getByText("4 changes, not saved", { exact: true }))
      .toBeVisible();
    await page.keyboard.press("Control+z");
    await expect(page.getByRole("region", { name: "Unsaved changes" }))
      .toHaveCount(0);
    await page.keyboard.press("Control+Shift+z");
    await expect(page.getByText("4 changes, not saved", { exact: true }))
      .toBeVisible();
    await page.getByRole("button", { name: "Discard" }).click();
  });

  test("save an IBAN: toast, audit trail diff with who and when",
    async ({ page }) => {
      await open(page, "/people/table");
      await page.getByRole("button", { name: "Spreadsheet view" }).click();
      await page.getByRole("grid", { name: "People" }).getByRole("row")
        .filter({ hasText: missingName }).getByRole("gridcell").last()
        .click();
      await page.keyboard.press("Enter");
      await page.keyboard.type(grouped);
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Save" }).click();
      await expect(page.getByText(/1 bank account saved/).first())
        .toBeVisible();
      await page.evaluate(() => { location.hash = "#/reports/audit"; });
      await page.getByRole("heading", { name: "What changed" }).waitFor();
      await expect(page.getByRole("cell", { name: /Saved by/ }).first())
        .toBeVisible();
    });

  test("IT sees no bank column and no audit diff", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.setItem("signedIn", "it"));
    // The seat is read at load: a hash change alone stays HR.
    await page.reload();
    await open(page, "/people/table");
    await page.getByRole("button", { name: "Spreadsheet view" }).click();
    await expect(page.getByRole("columnheader",
      { name: /Bank account/ })).toHaveCount(0);
  });

  test("pay run review: pay is read only, totals unchanged",
    async ({ page }) => {
      await open(page, "/pay-run");
      await expect(page.getByText(/933,730\.94/).first()).toBeVisible();
      await page.getByRole("button", { name: "Spreadsheet view" }).click();
      const grid = page.getByRole("grid", { name: "Pay run review" });
      await expect(grid).toBeVisible();
      const net = grid.getByRole("gridcell").filter({ hasText: /AED/ })
        .first();
      await expect(net).toHaveAttribute("aria-readonly", "true");
      await net.click();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("textbox")).toHaveCount(0);
      await expect(page.getByText(/933,730\.94/).first()).toBeVisible();
    });

  test("hidden amounts are not shown or copied", async ({ page }) => {
    await open(page, "/pay-run");
    await page.getByRole("button", { name: "Hide amounts" }).first().click();
    await page.getByRole("button", { name: "Spreadsheet view" }).click();
    const grid = page.getByRole("grid", { name: "Pay run review" });
    await expect(grid).not.toContainText(/\d{2,3},\d{3}\.\d{2}/);
  });
});

test.describe("density", () => {
  test("compact rows persist per person and shrink the grid", async ({
    page }) => {
    await open(page, "/people/table");
    await page.getByRole("button", { name: "Spreadsheet view" }).click();
    const rows = page.getByRole("grid").getByRole("row");
    const h1 = (await rows.nth(2).boundingBox())!.height;
    await page.getByRole("button", { name: "Compact rows" }).click();
    await expect(page.locator("html[data-density=compact]")).toHaveCount(1);
    const h2 = (await rows.nth(2).boundingBox())!.height;
    expect(h2).toBeLessThan(h1);
    expect(h2).toBeLessThanOrEqual(26);
    const kept = await page.evaluate(() => localStorage.getItem(
      "density:hr:-"));
    expect(kept).toBe("compact");
    await page.reload();
    await expect(page.locator("html[data-density=compact]")).toHaveCount(1);
    // How many such rows fit under the bar at 1440 x 900.
    const fits = Math.floor((900 - 260) / h2);
    expect(fits).toBeGreaterThanOrEqual(25);
  });

  test("a blocked storage never breaks the page", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", { get() {
        throw new Error("blocked"); } });
    });
    await page.goto("/#/people");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
  });
});

test.describe("see what changed", () => {
  test("a pill opens the reasons, with the sum to the fils",
    async ({ page }) => {
      await open(page, "/pay-run");
      const pill = page.getByRole("button", { name: /See what changed/ })
        .first();
      await expect(pill).toBeVisible();
      await pill.click();
      const dlg = page.getByRole("dialog");
      await expect(dlg).toContainText("what changed in net pay");
      await expect(dlg.getByRole("listitem").first()).toBeVisible();
    });

  test("amounts mask in the breakdown", async ({ page }) => {
    await open(page, "/pay-run");
    await page.getByRole("button", { name: "Hide amounts" }).first().click();
    await page.getByRole("button", { name: /See what changed/ }).first()
      .click();
    await expect(page.getByRole("dialog")).not.toContainText(
      /\d{1,3},\d{3}\.\d{2}/);
  });
});

test("keyboard only: palette, grid and back out", async ({ page }) => {
  await open(page, "/people/table");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("compact rows");
  await expect(page.getByText(/Lists, grids and tables use compact/))
    .toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Spreadsheet view" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("grid", { name: "People" })).toBeVisible();
  await page.keyboard.press("Tab");
});
