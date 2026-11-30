import { expect, test, type Page } from "@playwright/test";

/**
 * The Assistant's 'Rules used' drawer, the guards and the per-company
 * switch, desktop and phone. A role is chosen through the sign-in key.
 */
async function openAs(page: Page, who: string, hash: string,
  prefs?: object): Promise<void> {
  await page.addInitScript(([w, p]) => {
    localStorage.setItem("signedIn", w as string);
    if (p !== null) localStorage.setItem("prefs", JSON.stringify(p));
  }, [who, prefs ?? null]);
  await page.goto("about:blank");
  await page.goto(`/${hash}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const ask = async (page: Page, q: string, ar = false): Promise<void> => {
  await page.getByLabel(ar ? "اطرح سؤالا" : "Ask a question").fill(q);
  await page.locator("form button[type=submit]").first().click();
};

test("an employee opens Rules used and sees provider, rule and guards",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/ask");
    await expect(page.getByTestId("assist-demo")).toContainText(
      "Demo model: answers come from documented rules");
    await ask(page, "What is my leave balance?");
    await expect(page.getByTestId("assist-rule")).toContainText(
      "own.leave-balance");
    await page.getByRole("button", { name: "Rules used" }).click();
    const dlg = page.getByTestId("assist-rules-used");
    await expect(dlg.getByTestId("assist-provider")).toContainText(
      "Demo model");
    await expect(dlg.getByTestId("assist-path")).toContainText(
      "own.leave-balance");
    await expect(dlg.getByTestId("assist-guards")).toContainText(
      "Guards applied");
  });

test("IT is refused, the drawer says no pay, and no amount shows",
  async ({ page }) => {
    await openAs(page, "it", "#/assist/ask");
    await ask(page, "What was my net pay last month?");
    await expect(page.getByText("The IT manager gets no pay answers."))
      .toBeVisible();
    await page.getByRole("button", { name: "Rules used" }).click();
    await expect(page.getByTestId("assist-guards")).toContainText(
      "IT sees no pay");
    await expect(page.locator("body")).not.toContainText(/AED\s*[\d,]+\./);
    await expect(page.locator("body")).not.toContainText("933,730.94");
  });

test("Hide amounts masks the total in the answer", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await openAs(page, "hr", "#/assist/ask");
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await ask(page, "What is the total net pay?");
  await expect(page.getByTestId("assist-rule")).toBeVisible();
  await expect(page.locator("main")).toContainText("AED ••••••");
  await expect(page.locator("body")).not.toContainText("933,730.94");
});

test("the GM switches the Assistant off, sees the calm card, and on again",
  async ({ page }) => {
    await openAs(page, "gm", "#/assist/rules");
    const sw = page.getByRole("switch", { name: "Assistant on for this " +
      "company" });
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await page.getByRole("link", { name: "Back to the Assistant" }).first()
      .click();
    await ask(page, "What is my leave balance?");
    await expect(page.getByTestId("assist-guard")).toContainText(
      "switched off for this company");
    await page.getByRole("link", { name: "Open the Rules page" }).click();
    const back = page.getByRole("switch");
    await back.click();
    await expect(back).toHaveAttribute("aria-checked", "true");
  });

test("Arabic: the drawer is titled القواعد المستخدمة", async ({ page }) => {
  await openAs(page, "employee", "#/assist/ask", { lang: "ar" });
  await ask(page, "ما هو رصيد إجازاتي؟", true);
  await expect(page.getByTestId("assist-rule")).toBeVisible();
  await page.getByRole("button", { name: "القواعد المستخدمة" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "القواعد المستخدمة");
  await expect(page.getByTestId("assist-provider")).toContainText(
    "النموذج التجريبي");
});
