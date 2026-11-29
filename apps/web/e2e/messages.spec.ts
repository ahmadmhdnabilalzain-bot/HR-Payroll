import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

const roleAs = async (page: Page, name: string): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};
const clean = async (page: Page) => {
  await page.waitForTimeout(400);
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("HR writes to Jose; Jose reads it; HR sees Seen", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^Messages/ }).first().click();
  await expect(page.getByRole("heading", { level: 1, name: "Messages" }))
    .toBeVisible();
  await expect(page.getByText(/Private chats are visible only to the/))
    .toBeVisible();
  await page.getByRole("link", { name: /Jose Reyes/ }).first().click();
  const box = page.getByRole("textbox", { name: "Message Jose Reyes" });
  await box.fill("Your renewal is booked for Thursday.");
  await box.press("Enter");
  await expect(page.getByRole("log").getByText(
    "Your renewal is booked for Thursday.")).toBeVisible();
  await expect(page.getByText(/^(Delivered|Sent)$/)).toBeVisible();
  await clean(page);
  await page.goto("/#/messages");
  await roleAs(page, "Employee");
  await page.goto("/#/messages/dm-document");
  await expect(page.getByRole("heading", { name: /Fatima Al Ketbi/ }))
    .toBeVisible();
  await expect(page.getByRole("log").getByText(
    "Your renewal is booked for Thursday.")).toBeVisible();
  await page.goto("/#/messages");
  await roleAs(page, "HR manager");
  await page.getByRole("link", { name: /Jose Reyes/ }).first().click();
  await expect(page.getByText("Seen", { exact: true })).toBeVisible();
});

test("the employee acknowledges the holiday note and votes",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, "Employee");
    await page.goto("/#/messages/ch-announcements");
    await expect(page.getByText(/Holiday schedule/)).toBeVisible();
    await page.getByRole("button", { name: "Acknowledge" }).first().click();
    await expect(page.getByText("Acknowledged", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: /Thursday 17 December/ })
      .click();
    await expect(page.getByRole("button", { name: /Thursday 17 December/ }))
      .toHaveAttribute("aria-pressed", "true");
    await clean(page);
  });

test("IT cannot open a chat it is not in", async ({ page }) => {
  await page.goto("/");
  await roleAs(page, "IT manager");
  await page.goto("/#/messages/dm-shift");
  await expect(page.getByText("This conversation is not here"))
    .toBeVisible();
  await expect(page.getByText(/swap Thursday/)).toHaveCount(0);
});

test("a new message from the picker, and hidden amounts mask chat",
  async ({ page }) => {
    await page.goto("/");
    await roleAs(page, "Team manager");
    await page.goto("/#/messages/new");
    await page.getByPlaceholder("Name, role, department or grade")
      .fill("grade 8 finance");
    await page.getByRole("list", { name: "People" })
      .getByText("Karim Saade").click();
    await page.getByRole("button", { name: "Open chat" }).click();
    await expect(page.getByText(/start of your conversation with Karim/))
      .toBeVisible();
    const box = page.getByRole("textbox", { name: "Message Karim Saade" });
    await box.fill("Do you have five minutes for the cost centre file?");
    await box.press("Enter");
    const log = page.getByRole("log");
    await expect(log.getByText(/five minutes for the cost centre/))
      .toBeVisible();
    await expect(log.getByText(/^(Delivered|Sent)$/)).toBeVisible();
    await page.goto("/#/messages/ch-team");
    await expect(page.getByText(/AED 45 a head/)).toBeVisible();
    await page.goto("/#/");
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("hide amounts");
    await page.keyboard.press("Enter");
    await page.goto("/#/messages/ch-team");
    await expect(page.getByText(/AED ••••••/)).toBeVisible();
    await expect(page.getByText(/AED 45/)).toHaveCount(0);
    for (const h of ["#/messages", "#/messages/ch-team",
      "#/messages/ch-announcements", "#/messages/new"]) {
      await page.goto(`/${h}`);
      await expect(page.locator("main :is(h1, h2):visible").first())
        .toBeVisible();
      const text = await page.evaluate(() => document.body.innerText +
        [...document.querySelectorAll("[aria-label],[title]")].map((el) =>
          `${el.getAttribute("aria-label") ?? ""} ` +
          (el.getAttribute("title") ?? "")).join(" "));
      expect([h, findMoney(text)]).toEqual([h, []]);
    }
  });

test("HR posts to one department and sees who has read it",
  async ({ page }) => {
    await page.goto("/#/messages/ch-announcements");
    await page.getByRole("combobox", { name: "To" })
      .selectOption({ label: "Finance" });
    const box = page.getByRole("textbox", { name: "Write an announcement" });
    await box.fill("Finance: the month-end close moves to Thursday.");
    await page.getByRole("button", { name: "Post" }).click();
    const card = page.getByRole("article").filter({ hasText:
      "month-end close moves" });
    await expect(card.getByText("To: Finance")).toBeVisible();
    await expect(card.getByText(/^Seen by 0 of \d+/)).toBeVisible();
    await clean(page);
  });
