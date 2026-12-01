import { expect, test, type Page } from "@playwright/test";

/**
 * The leaver signs their own settlement document in the app (LEDGER
 * 24ck, 24cl): HR issues it, the leaver signs in, reads their own lines
 * and signs with a typed name, and the cancellation step opens for HR.
 * Another employee and the IT manager find nothing; Hide amounts masks
 * the page. One worker, one browser:
 *   pnpm e2e:shard resign
 */
const EXIT = "#/pay-run/more/exit/emp-014";
const LEAVER = "emp-014";
const NAME = "James Whitfield";

/** The story starts with the leaver's document signed (exitdocs/
 * seed.ts). HR takes the signature back and withdraws it, so the walk
 * below starts from nothing issued. Call on the Settlement document tab.
 */
async function clearSeeded(page: Page): Promise<void> {
  const main = page.locator("main");
  await expect(main).toContainText("SD-2026-0001");
  await main.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(main).toContainText("Waiting for the signature");
  await main.getByRole("button", { name: "Withdraw", exact: true }).click();
  await expect(main).toContainText("Not issued yet");
}

async function asRole(page: Page, name: RegExp): Promise<void> {
  await page.locator("button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
};

/** Sign in as another person: the choice lives in localStorage, the
 * demo story in the tab, so a reload keeps the story. */
async function signInAs(page: Page, who: string): Promise<void> {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

test("the leaver signs in the app; the cancellation step then opens",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    test.setTimeout(240000);
    await page.goto("/");
    await asRole(page, /^HR/);
    await go(page, EXIT);
    await page.getByRole("tab", { name: "Settlement document" }).click();
    await clearSeeded(page);
    // The default document is the settlement, unchanged by the settings.
    await expect(page.locator("main")).toContainText("191,702.27");
    // The days served are derived from the records (24cm, 24cn): shown
    // read-only with their basis, and there is nothing to type.
    await expect(page.getByTestId("notice-served")).toContainText(
      "Derived from the attendance record: 40 of 40 notice days");
    await expect(page.getByTestId("notice-served").locator("input"))
      .toHaveCount(0);
    await page.getByRole("button", { name: "Issue the settlement document" })
      .click();
    await expect(page.locator("main")).toContainText(
      "Waiting for the signature");

    // The leaver signs in as themselves and finds their own document.
    await signInAs(page, LEAVER);
    await go(page, "#/exitdoc");
    const main = page.locator("main");
    await expect(main).toContainText("Your settlement document");
    await expect(main).toContainText("191,702.27");
    await expect(main).not.toContainText("Record the signed copy");

    // Hide amounts masks the page.
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(main).not.toContainText("191,702");
    await page.getByRole("button", { name: /Show amounts/ }).first()
      .click();

    // A wrong name is refused; the right name and a tick sign it.
    await main.getByLabel("Your name").fill("Somebody Else");
    await main.getByLabel("I have read this document.").check();
    await main.getByRole("button", { name: "Sign", exact: true }).click();
    await expect(main.getByRole("alert")).toContainText(
      "Type the name exactly");
    await main.getByLabel("Your name").fill(NAME);
    await main.getByRole("button", { name: "Sign", exact: true }).click();
    await expect(main).toContainText(`Signed by ${NAME}`);

    // HR sees the step open.
    await signInAs(page, "hr");
    await go(page, EXIT);
    const visa = page.locator("main").locator("li",
      { hasText: "Residence visa cancelled" });
    await expect(visa.getByRole("button", { name: /Mark done/ }))
      .toBeEnabled();
  });

test("another employee and the IT manager cannot open it", async ({ page },
info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  test.setTimeout(240000);
  await page.goto("/");
  await asRole(page, /^HR/);
  await go(page, EXIT);
  // The story's seeded document is already issued and signed.
  await page.getByRole("tab", { name: "Settlement document" }).click();
  await expect(page.locator("main")).toContainText("SD-2026-0001");

  await signInAs(page, "employee");
  await go(page, "#/exitdoc");
  await expect(page.locator("main")).toContainText("Not issued yet");
  await expect(page.locator("main")).toContainText(
    "Your settlement document appears here once HR issues it");
  await expect(page.locator("main")).not.toContainText("191,702");
  // An id in the address opens nothing.
  await go(page, `#/exitdoc/${LEAVER}`);
  await expect(page.locator("main")).not.toContainText("191,702");
  await expect(page.locator("main")).not.toContainText(
    "Your settlement document");

  await signInAs(page, "it");
  await go(page, "#/exitdoc");
  await expect(page.locator("main")).not.toContainText("191,702");
  await expect(page.locator("main")).not.toContainText(
    "Your settlement document");
});
