import { expect, test, type Page } from "@playwright/test";

/**
 * Messages across entities (LEDGER 24cx). With Group view on, HR starts
 * a chat with a colleague of Zarqan Gulf Services (the entity shows
 * beside the name), sends a message (Sent or Delivered), and finds the
 * inbound chat from Zarqan Digital. The IT manager cannot start one.
 * With Group view off Messages is as it always was.
 */
const roleAs = async (page: Page, name: string): Promise<void> => {
  await page.locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitemradio", { name }).click();
};
const GULF = "Zarqan Gulf Services LLC";
const DIGITAL = "Zarqan Digital Services FZ-LLC";

async function groupOn(page: Page): Promise<void> {
  await page.goto("/#/entities/setup");
  const sw = page.getByTestId("group-view-switch");
  await expect(sw).toBeVisible({ timeout: 30_000 });
  if ((await sw.getAttribute("aria-pressed")) !== "true") await sw.click();
  await expect(sw).toHaveAttribute("aria-pressed", "true");
}

test("group view off: Messages has no group people", async ({ page }) => {
  await page.goto("/");
  await page.goto("/#/messages");
  await expect(page.getByText("Handover with Zarqan Digital"))
    .toHaveCount(0);
  await page.goto("/#/messages/new");
  await expect(page.getByRole("group", { name: "Show only" }))
    .toHaveCount(0);
  await page.getByPlaceholder("Name, role, department or grade")
    .fill("Faisal");
  await expect(page.getByText("No one matches.")).toBeVisible();
  await page.goto("/#/messages/to/grp-007");
  await expect(page.getByText("This conversation is not here"))
    .toBeVisible();
});

test("HR chats across entities; IT cannot start one", async ({ page },
  info) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await groupOn(page);
  await page.goto("/#/messages");

  // The seeded inbound chat, with its entity beside the sender.
  const list = page.getByRole("list", { name: "Conversations" });
  await expect(list.getByText("Handover with Zarqan Digital"))
    .toBeVisible();
  await list.getByText("Handover with Zarqan Digital").click();
  const log = page.getByRole("log");
  await expect(log.getByText(/engineering handover plan/)).toBeVisible();
  await expect(log.getByText(DIGITAL)).toBeVisible();
  await expect(log.getByText(/^Rania Haddad/).first()).toBeVisible();

  // Start a chat with a colleague of the Gulf entity.
  await page.goto("/#/messages/new");
  await expect(page.getByRole("group", { name: "Show only" }))
    .toBeVisible();
  await page.getByPlaceholder("Name, role, department or grade")
    .fill("gulf services faisal");
  const people = page.getByRole("list", { name: "People" });
  await expect(people.getByText(GULF)).toBeVisible();
  await page.getByRole("button", { name: "Other entities" }).click();
  await people.getByText("Faisal Al Harbi").click();
  await page.getByRole("button", { name: "Open chat" }).click();
  await expect(page.getByText(/start of your conversation with Faisal/))
    .toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })
    .getByText(GULF)).toBeVisible();
  const box = page.getByRole("textbox", { name: "Message Faisal Al Harbi" });
  await box.fill("Can we align on the Riyadh onboarding dates?");
  await box.press("Enter");
  await expect(page.getByRole("log").getByText(/Riyadh onboarding/))
    .toBeVisible();
  await expect(page.getByRole("log").getByText(/^(Delivered|Sent)$/))
    .toBeVisible();
  if (info.project.name === "phone") {
    await page.getByRole("link", { name: "Messages" }).first().click();
  }
  await expect(page.getByRole("list", { name: "Conversations" })
    .getByText(GULF)).toBeVisible();

  // The IT manager has no way to start one and sees only their chats.
  await roleAs(page, "IT manager");
  await page.goto("/#/messages/new");
  await expect(page.getByRole("group", { name: "Show only" }))
    .toHaveCount(0);
  await page.getByPlaceholder("Name, role, department or grade")
    .fill("Faisal");
  await expect(page.getByText("No one matches.")).toBeVisible();
  await page.goto("/#/messages/to/grp-007");
  await expect(page.getByText("This conversation is not here"))
    .toBeVisible();
  await page.goto("/#/messages");
  await expect(page.getByText("Handover with Zarqan Digital"))
    .toHaveCount(0);
});
