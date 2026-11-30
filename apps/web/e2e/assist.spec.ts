import { expect, test, type Page } from "@playwright/test";

/**
 * The Assistant (documented rules over the person's own records) and the
 * receipt scanner, desktop and phone. A role is chosen through the
 * sign-in key, so the same steps run at both widths.
 */
async function openAs(page: Page, who: string, hash: string,
  prefs?: object): Promise<void> {
  await page.addInitScript(([w, p]) => {
    localStorage.setItem("signedIn", w as string);
    if (p !== null) localStorage.setItem("prefs", JSON.stringify(p));
  }, [who, prefs ?? null]);
  await page.goto(`/${hash}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const ask = async (page: Page, q: string): Promise<void> => {
  await page.getByLabel("Ask a question").fill(q);
  await page.getByRole("button", { name: "Ask", exact: true }).click();
};

test("an employee asks in words and sees the rule, records and why",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/ask");
    await expect(page.getByText(/documented rules/).first()).toBeVisible();
    await ask(page, "What is my leave balance?");
    await expect(page.getByTestId("assist-rule")).toContainText(
      "Rule own.leave-balance:");
    await expect(page.getByText(/Annual leave:/)).toBeVisible();
    const rec = page.getByRole("link", { name: "My leave" });
    await expect(rec).toHaveAttribute("href", "#/me/leave");
    await page.getByRole("button", { name: "Why this answer" }).click();
    const dlg = page.getByRole("dialog");
    await expect(dlg).toContainText("The rule that matched");
    await expect(dlg).toContainText("How it was worked out");
    await dlg.getByRole("button").first().click();
    await rec.click();
    await expect(page).toHaveURL(/#\/me\/leave$/);
  });

test("a chip asks the question, and no rule means a plain no",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/ask");
    await page.getByRole("button", { name: "Which payslips can I open?" })
      .click();
    await expect(page.getByTestId("assist-rule")).toContainText(
      "own.payslip-months");
    await ask(page, "tell me a joke about camels");
    await expect(page.getByText("No rule matched those words"))
      .toBeVisible();
    await expect(page.getByText("Nearest rules")).toBeVisible();
    await page.getByRole("button", { name: "What is my leave balance?" })
      .last().click();
    await expect(page.getByTestId("assist-rule")).toContainText(
      "own.leave-balance");
    await ask(page, "What is our headcount?");
    await expect(page.getByText("Your role cannot ask that")).toBeVisible();
  });

test("roles widen the answers: team for a manager, company for HR",
  async ({ page }) => {
    await openAs(page, "manager", "#/assist/ask");
    await expect(page.getByRole("button", { name: "Who is on leave this " +
      "week?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "What is our headcount?" }))
      .toHaveCount(0);
    await openAs(page, "hr", "#/assist/ask");
    await ask(page, "What is our headcount?");
    await expect(page.getByTestId("assist-rule")).toContainText(
      "company.headcount");
    await ask(page, "How much is the payroll total?");
    await expect(page.locator("main")).toContainText("933,730.94");
    await ask(page, "tell me a joke about camels");
    await expect(page.getByRole("link", { name: "Try the report finder" }))
      .toBeVisible();
  });

test("the IT manager gets no pay answer", async ({ page }) => {
  await openAs(page, "it", "#/assist/ask");
  await expect(page.getByRole("button", { name: /payroll total/ }))
    .toHaveCount(0);
  await ask(page, "What was my net pay last month?");
  await expect(page.getByText("The IT manager gets no pay answers."))
    .toBeVisible();
  await expect(page.locator("main")).not.toContainText("933,730.94");
});

test("Hide amounts masks a pay answer", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await openAs(page, "hr", "#/assist/ask");
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await ask(page, "How much is the payroll total?");
  await expect(page.getByTestId("assist-rule")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("933,730.94");
});

test("the Rules page lists every rule and opens an example",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/rules");
    for (const id of ["own.leave-balance", "company.net-pay",
      "finder.report"]) {
      await expect(page.locator("main").getByText(id, { exact: true }))
        .toBeVisible();
    }
    await expect(page.getByText("Receipt category rules")).toBeVisible();
    await page.getByRole("link", { name: "What is my leave balance?" })
      .click();
    await expect(page.getByTestId("assist-rule")).toContainText(
      "own.leave-balance");
  });

test("the Assistant answers in Arabic, with Arabic words",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/ask", { lang: "ar",
      theme: "light" });
    await expect(page.locator("html[lang=ar]")).toHaveCount(1);
    await ask(page, "ما هو رصيد إجازاتي؟");
    await expect(page.getByTestId("assist-rule")).toContainText(
      "own.leave-balance");
  });

test("the scanner reads a sample, marks each field and saves a draft",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/scan");
    await expect(page.getByText(
      /Reads text only; a photo is not read in this demo/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Restaurant bill with VAT" })
      .click();
    await expect(page.getByTestId("mark-merchant")).toHaveText("Found");
    await expect(page.getByTestId("mark-total")).toHaveText("Found");
    await expect(page.getByTestId("mark-category")).toContainText(
      "Guessed");
    await expect(page.getByLabel("Total (AED)")).toHaveValue("144.90");
    await expect(page.getByLabel("VAT amount (AED)")).toHaveValue("6.90");
    await page.getByLabel("Total (AED)").fill("145.00");
    await expect(page.getByText("You changed this")).toBeVisible();
    await page.getByLabel("Total (AED)").fill("144.90");
    await page.getByRole("button", { name: "Save as a draft claim" })
      .click();
    await expect(page).toHaveURL(/#\/me\/expenses$/);
    await expect(page.getByText(/A claim is ready from a document/))
      .toBeVisible();
    await page.getByRole("button", { name: "Open the claim" }).click();
    const form = page.getByRole("dialog");
    await expect(form.getByLabel(/Amount/).first()).toHaveValue("144.90");
    await expect(form.getByLabel(/VAT/).first()).toHaveValue("6.90");
  });

test("a missing total stays missing and blocks the save plainly",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/scan");
    await page.getByRole("button", { name: "Receipt with no total" })
      .click();
    await expect(page.getByTestId("mark-total")).toHaveText(
      "Missing: enter it");
    await expect(page.getByText(/To save: enter the total/)).toBeVisible();
    const save = page.getByRole("button", { name: "Save as a draft claim" });
    await expect(save).toBeDisabled();
    await page.getByLabel("Total (AED)").fill("105.75");
    await expect(save).toBeEnabled();
  });

test("the Arabic sample reads Arabic digits as exact amounts",
  async ({ page }) => {
    await openAs(page, "manager", "#/assist/scan");
    await page.getByRole("button", { name: "Receipt in Arabic" }).click();
    await expect(page.getByLabel("Total (AED)")).toHaveValue("60.90");
    await expect(page.getByLabel("VAT amount (AED)")).toHaveValue("2.90");
    await expect(page.getByLabel("Date")).toHaveValue("2026-10-09");
  });

test("a second save of the same receipt warns and asks for a reason",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/scan");
    await page.getByRole("button", { name: "Taxi fare" }).click();
    await page.getByRole("button", { name: "Save as a draft claim" })
      .click();
    await expect(page).toHaveURL(/#\/me\/expenses$/);
    await page.goto("/#/assist/scan");
    await page.getByRole("button", { name: "Taxi fare" }).click();
    await expect(page.getByText("This may already be a claim"))
      .toBeVisible();
    const save = page.getByRole("button", { name: "Save as a draft claim" });
    await expect(save).toBeDisabled();
    await page.getByLabel("Why save it again?").fill("A second ride");
    await expect(save).toBeEnabled();
  });

test("a photo is refused plainly, and nothing waits for HR",
  async ({ page }) => {
    await openAs(page, "employee", "#/assist/scan");
    await page.locator("input[type=file]").setInputFiles({ name: "r.png",
      mimeType: "image/png", buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47]) });
    await expect(page.getByText(/r\.png is not a text file/)).toBeVisible();
    await page.getByRole("button", { name: "Restaurant bill with VAT" })
      .click();
    await page.getByRole("button", { name: "Save as a draft claim" })
      .click();
    await expect(page).toHaveURL(/#\/me\/expenses$/);
    await page.evaluate(() => localStorage.setItem("signedIn", "hr"));
    await page.reload();
    await page.evaluate(() => { location.hash = "#/reports/dashboard-hr"; });
    await expect(page.locator("main tbody tr", { hasText:
      "Waiting for a decision" })).toContainText("4");
  });

test("the scanner and the Assistant are in the Me and Requests panels",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "panels: top bar");
    await openAs(page, "employee", "#/home");
    await page.getByRole("button", { name: "Search" }).first().click();
    await page.keyboard.type("scan a receipt");
    await expect(page.getByRole("option", { name: /Scan a receipt/ })
      .first()).toBeVisible();
  });
