import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("chat-cards-flow", async ({ page }) => {
  await page.goto("/#/notify-cards");
  await expect(page.getByRole("heading", { level: 1,
    name: "Chat cards" })).toBeVisible();
  const test1 = page.getByRole("button",
    { name: "Post a test card to the demo webhook" });
  await expect(test1).toBeDisabled();
  await clean(page);

  await page.getByRole("checkbox",
    { name: /Post decisions to chat/ }).check();
  await page.getByRole("radio", { name: "Slack" }).check();
  await expect(page.getByText("Preview: nothing is posted")).toBeVisible();
  const mock = page.getByTestId("card-mock");
  await expect(mock).toHaveAttribute("data-tool", "slack");
  await page.getByRole("button", { name: "Show the JSON" }).click();
  await expect(page.getByTestId("card-json")).toContainText('"blocks"');
  await clean(page);

  await test1.click();
  await expect(page.getByTestId("post-log").getByText("Delivered"))
    .toBeVisible();

  await page.getByRole("radio", { name: "Microsoft Teams" }).check();
  await page.getByLabel("Channel name").fill("https://hooks.example/x");
  await page.getByRole("button", { name: "Save the name" }).click();
  await expect(page.getByRole("alert")).toContainText("link or a key");
  await page.getByLabel("Channel name").fill("unreachable-ops");
  await page.getByRole("button", { name: "Save the name" }).click();
  await test1.click();
  await expect(page.getByTestId("post-log")
    .getByText("The demo channel is unreachable.")).toBeVisible();
  await clean(page);

  const post = page.getByRole("button", { name: /^Post to chat:/ }).first();
  await post.click();
  await expect(page.getByTestId("post-log").getByText("CARD-0003"))
    .toBeVisible();

  await page.getByRole("button", { name: "Demo: press Sign off" }).click();
  await expect(page).toHaveURL(/act=sign-off#\/item\/decision\//);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/#/");
  await expect(page.getByText(/Waiting for a decision/).first())
    .toBeVisible();
});
