import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  // A tab change fades the panel out and the next one in; let the motion
  // finish, so axe reads the colours and not a half-faded panel.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .map((a) => a.finished.catch(() => undefined))));
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("video interview links: book with a Demo meeting connector link",
  async ({ page }) => {
    await page.goto("/#/hire-extras");
    const row = page.locator('li[data-feature="video"]');
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row.getByText("On", { exact: true })).toBeVisible();
    await clean(page);

    await page.goto("/#/people/recruiting/slots");
    await expect(page.getByRole("heading", { level: 1,
      name: "Interview slots and links" })).toBeVisible();
    const form = page.locator("form", { has: page.getByRole("heading",
      { name: "Book an interview" }) });
    await form.getByRole("list", { name: "Suggested slots" })
      .getByRole("button").first().click();
    await form.getByRole("button", { name: "Create link with Demo meeting " +
      "connector" }).click();
    await expect(form.getByLabel("Video-meeting link (https, optional)"))
      .toHaveValue(/^https:\/\/meetings\.demo\.invalid\/room\//);
    await form.getByRole("button", { name: "Book the interview" }).click();
    await expect(page.getByText("Interview booked. The panel is told in " +
      "the app.")).toBeVisible();
    await expect(page.getByText(/Made by the Demo meeting connector/)
      .first()).toBeVisible();
    await expect(page.locator('a[href^="https://meetings.demo.invalid/' +
      'room/"]').first()).toBeVisible();
    await clean(page);
  });
