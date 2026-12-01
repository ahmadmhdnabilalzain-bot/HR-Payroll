import { expect, test, type Page } from "@playwright/test";

/**
 * Contracts, one walk on desktop and on the phone: the overview and its
 * tiles, the register and a tile's list, a contract made from a template,
 * sent for review and signed off step by step, an obligation added, a
 * renewal as a new version, and the other pages. Nothing in the walk
 * throws, no heading is missing, and every link and button it presses
 * does something. The demo's story is kept in the page (a reload would
 * start it again), so every move is a hash change or a click.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

/** The register's count line (the app has its own live region too). */
const status = (page: Page) => page.locator("main").getByRole("status");

/** A section link of the contract page (the app has its own nav too). */
const sec = (page: Page, name: string) => page.getByRole("navigation",
  { name: "Contract sections" }).getByRole("link", { name, exact: true });

function watch(page: Page): string[] {
  const bad: string[] = [];
  page.on("pageerror", (e) => bad.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") bad.push(`console: ${m.text()}`);
  });
  return bad;
}

/** The page shows a heading, some content and no raw word key. */
async function shows(page: Page, hash: string): Promise<void> {
  await go(page, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  const text = await page.locator("main").innerText();
  expect(text.trim().length, hash).toBeGreaterThan(40);
  await expect(page.locator("main")).not.toContainText(
    /\b(ov|reg|con|form|step|ob|obs|lib|set|hist|x)\.[a-z][a-zA-Z.-]+/);
}

const ROUTES = ["#/contracts", "#/contracts/register",
  "#/contracts/register/expiring-30", "#/contracts/register/expiring-60",
  "#/contracts/register/expiring-90", "#/contracts/register/expired",
  "#/contracts/register/awaiting", "#/contracts/obligations",
  "#/contracts/obligations/overdue", "#/contracts/library",
  "#/contracts/setup", "#/contracts/new", "#/contracts/new/tpl-lease",
  "#/contracts/contract/con-s1", "#/contracts/contract/con-s1/steps",
  "#/contracts/contract/con-s1/obligations",
  "#/contracts/contract/con-s1/documents",
  "#/contracts/contract/con-s1/links",
  "#/contracts/contract/con-s1/history",
  "#/contracts/contract/con-s6/steps", "#/contracts/contract/con-s8/edit",
  "#/contracts/contract/con-s7"];

test("every Contracts page shows its content", async ({ page }) => {
  const bad = watch(page);
  await page.goto("/");
  for (const hash of ROUTES) await shows(page, hash);
  expect(bad).toEqual([]);
});

test("every page has an explain drawer that opens and closes",
  async ({ page }) => {
    await page.goto("/");
    for (const hash of ["#/contracts", "#/contracts/register",
      "#/contracts/obligations", "#/contracts/library", "#/contracts/setup",
      "#/contracts/contract/con-s1"]) {
      await go(page, hash);
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      await page.getByRole("button", { name: /Rules used/ }).first()
        .click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expect(page.getByRole("dialog")).toContainText(/Rules used|Total/);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });

test("overview tiles open the lists they count", async ({ page }) => {
  const bad = watch(page);
  await page.goto("/");
  await go(page, "#/contracts");
  await expect(h1(page, "Contracts overview")).toBeVisible();
  await expect(page.getByText("Renewal calendar")).toBeVisible();
  await expect(page.getByText(/not an electronic signature/).first())
    .toBeVisible();
  const tiles: [string, RegExp, string][] = [
    ["Ending in 30 days", /#\/contracts\/register\/expiring-30/, "CON-0001"],
    ["Ending in 60 days", /expiring-60/, "CON-0004"],
    ["Ending in 90 days", /expiring-90/, "CON-0003"],
    ["Expired", /register\/expired/, "CON-0005"],
    ["Awaiting sign-off", /register\/awaiting/, "CON-0006"],
  ];
  for (const [name, url, ref] of tiles) {
    await go(page, "#/contracts");
    await page.locator("main li").getByRole("link", { name, exact: true })
      .click();
    await expect(page).toHaveURL(url);
    await expect(h1(page, "Contract register")).toBeVisible();
    await expect(page.locator("main")).toContainText(ref);
  }
  await go(page, "#/contracts");
  await page.locator("main li").getByRole("link", { name:
    "Overdue obligations", exact: true }).click();
  await expect(page).toHaveURL(/obligations\/overdue/);
  await expect(page.locator("main")).toContainText("Send the renewal " +
    "proposal");
  // A tile's number opens its working.
  await go(page, "#/contracts");
  await page.locator("[data-explain-src='contracts-d30']").click();
  await expect(page.getByRole("dialog")).toContainText("CON-0001");
  await page.keyboard.press("Escape");
  expect(bad).toEqual([]);
});

test("register: filter and search", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/contracts/register");
  await expect(h1(page, "Contract register")).toBeVisible();
  await expect(status(page)).toContainText("10 contracts");
  await page.getByLabel("Kind").selectOption("lease");
  await expect(status(page)).toContainText("2 contracts");
  await page.getByLabel("Kind").selectOption("");
  await page.getByLabel("Search").fill("courier");
  await expect(status(page)).toContainText("1 contracts");
  await page.locator("main ul a", { hasText: "CON-0005" }).first().click();
  await expect(page).toHaveURL(/contract\/con-s5/);
  await expect(page.locator("main")).toContainText("Expired");
});

test("a contract: add, send, sign off in order, obligation, renew",
  async ({ page }) => {
    test.setTimeout(120000);
    const bad = watch(page);
    await page.goto("/");
    await go(page, "#/contracts/library");
    await expect(page.getByText(/company's own lawyer/).first())
      .toBeVisible();
    await page.getByRole("link", { name: "Start a contract" }).first()
      .click();
    await expect(page).toHaveURL(/#\/contracts\/new\/tpl-/);

    // The form, from a template.
    await go(page, "#/contracts/new/tpl-service");
    await expect(h1(page, "New contract")).toBeVisible();
    await page.getByLabel("Title in English").fill("Pest control visits");
    await page.getByLabel("Other party").fill("Oasis Pest Care LLC");
    await page.getByLabel("Starts", { exact: true }).fill("2026-10-27");
    await page.getByLabel("Ends", { exact: true }).fill("2026-11-26");
    await expect(page.getByText(/Last day to give notice/)).toBeVisible();
    // An employee-related contract holds no value.
    await page.getByLabel("Kind").selectOption("employee");
    await expect(page.getByText(/holds no pay or value/).first())
      .toBeVisible();
    await page.getByLabel("Kind").selectOption("service");
    await page.getByRole("button", { name: "Save contract" }).click();
    await expect(page).toHaveURL(/#\/contracts\/contract\/con-11/);
    await expect(h1(page, /CON-0011 Pest control visits/)).toBeVisible();
    await expect(page.getByText("Draft", { exact: true }).first())
      .toBeVisible();

    // Send for review: a reviewer, then the final signatory.
    await sec(page, "Sign-off steps").click();
    await expect(page.getByText(/internal sign-off record, not an electronic/)
      .first()).toBeVisible();
    await page.getByLabel("Final signatory").selectOption({
      label: "Fatima Al Ketbi" });
    await page.getByRole("button", { name: "Send for review" }).click();
    await expect(page.getByText("Sent for review.")).toBeVisible();
    await expect(page.getByText("Waiting for this person now.").first())
      .toBeVisible();

    // Sign off through the steps, in order.
    await page.getByLabel("Note (optional)").fill("Checked the terms");
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByText("Signed off.").first()).toBeVisible();
    await expect(page.getByText("Checked the terms")).toBeVisible();
    await page.getByRole("button", { name: "Sign off", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Sign off",
      exact: true })).toHaveCount(0);
    await sec(page, "Details").click();
    await expect(page.locator("main")).toContainText("Active");

    // An obligation, due soon.
    await sec(page, "Obligations").click();
    await page.getByLabel("What is to be done").fill("Check the first visit");
    await page.getByLabel("Due on").fill("2026-10-01");
    await page.getByRole("button", { name: "Add obligation" }).click();
    await expect(page.getByText("Obligation added.")).toBeVisible();
    await expect(page.locator("main")).toContainText("Overdue");
    await page.getByRole("button", { name: "Mark done" }).first().click();
    await expect(page.locator("main")).toContainText("Done");

    // A document and a link, with no other module to pick from or with
    // one: either way a name is kept and shown.
    await sec(page, "Documents").click();
    await expect(h1(page, /CON-0011/)).toBeVisible();
    await page.getByRole("button", { name: "Add document" }).first()
      .click();
    await expect(page.getByText("Document added.").first()).toBeVisible();
    await expect(page.locator("main")).toContainText("Added by");
    await sec(page, "Links").click();
    for (const heading of ["CRM deals", "Suppliers"]) {
      await page.getByRole("region", { name: heading })
        .getByRole("button", { name: "Add link" }).first().click();
      await expect(page.getByRole("region", { name: heading })
        .getByText("Picked from the record.")).toBeVisible();
    }
    // The seeded orders are found by their number; a word that is on no
    // order finds none.
    const orders = page.getByRole("region", { name: "Purchase orders" });
    await orders.getByLabel("Find an order").fill("PO-0001");
    await expect(orders.getByText("PO-0001", { exact: true }))
      .toBeVisible();
    await expect(orders.getByText("No match.")).toHaveCount(0);
    await orders.getByLabel("Find an order").fill("PO-9999");
    await expect(orders.getByText("No match.")).toBeVisible();
    await sec(page, "History").click();
    await expect(page.locator("main")).toContainText("Obligation added");

    // Renew as a new version.
    await sec(page, "Details").click();
    await page.getByLabel("Term in months").fill("6");
    await page.getByRole("button", { name: "Renew contract" }).click();
    await expect(page).toHaveURL(/#\/contracts\/contract\/con-12/);
    await expect(h1(page, /CON-0012/)).toBeVisible();
    await expect(page.locator("main")).toContainText("Renewed from");
    await expect(page.locator("main")).toContainText("CON-0011");
    await go(page, "#/contracts/contract/con-11");
    await expect(page.locator("main")).toContainText("Renewed");
    await expect(page.locator("main")).toContainText("Renewed as");

    // The register shows both versions.
    await go(page, "#/contracts/register");
    await expect(page.locator("main").getByRole("status"))
      .toContainText("12 contracts");
    expect(bad).toEqual([]);
  });

test("decline with a reason, and end a contract", async ({ page }) => {
  await page.goto("/");
  // Contract 6 waits on the General manager: HR sees whose turn it is.
  await go(page, "#/contracts/contract/con-s6/steps");
  await expect(page.locator("main")).toContainText("Waiting for");
  // A draft goes for review and is declined by its signatory.
  await go(page, "#/contracts/contract/con-s8/steps");
  await page.getByLabel("Final signatory").selectOption({
    label: "Fatima Al Ketbi" });
  await page.getByLabel("Add a reviewer before the final sign-off")
    .uncheck();
  await page.getByRole("button", { name: "Send for review" }).click();
  await page.getByLabel("Reason for declining").fill("Terms not agreed");
  await page.getByRole("button", { name: "Decline", exact: true }).click();
  await expect(page.getByText("Declined.").first()).toBeVisible();
  await expect(page.locator("main")).toContainText("Terms not agreed");
  await page.getByRole("button", { name: "Reopen as a draft" }).click();
  await expect(page.getByRole("button", { name: "Send for review" }))
    .toBeVisible();
  // End a live contract with a reason.
  await go(page, "#/contracts/contract/con-s2");
  await page.getByLabel("Reason for ending").fill("Moved to another firm");
  await page.getByRole("button", { name: "End contract" }).click();
  await expect(page.getByText("Contract ended.")).toBeVisible();
  await go(page, "#/contracts/contract/con-s2/history");
  await expect(page.locator("main")).toContainText("Ended");
});

test("setup and the library", async ({ page }) => {
  await page.goto("/");
  await go(page, "#/contracts/setup");
  await expect(h1(page, "Contract reminders")).toBeVisible();
  await page.getByLabel("Remind this many days before the end")
    .fill("45");
  await page.getByRole("button", { name: "Save settings", exact: true })
    .click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await page.getByLabel("Remind this many days before the end")
    .fill("0");
  await expect(page.getByRole("button", { name: "Save settings", exact: true }))
    .toBeDisabled();
  await go(page, "#/contracts/library");
  await expect(page.locator("main li strong", { hasText: "Governing law" }))
    .toBeVisible();
  await expect(page.locator("main")).toContainText("Customer agreement");
});
