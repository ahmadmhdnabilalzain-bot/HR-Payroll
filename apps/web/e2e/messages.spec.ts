import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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
    await page.getByText("Karim Saade").click();
    await page.getByRole("button", { name: "Open chat" }).click();
    await expect(page.getByText(/start of your conversation with Karim/))
      .toBeVisible();
    await page.goto("/#/messages/ch-team");
    await expect(page.getByText(/AED 45 a head/)).toBeVisible();
    await page.goto("/#/");
    await page.keyboard.press("Control+k");
    await page.getByRole("combobox").fill("hide amounts");
    await page.keyboard.press("Enter");
    await page.goto("/#/messages/ch-team");
    await expect(page.getByText(/AED ••••••/)).toBeVisible();
    await expect(page.getByText(/AED 45/)).toHaveCount(0);
  });
