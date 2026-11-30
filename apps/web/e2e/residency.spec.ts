import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const clean = async (page: Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

async function asRole(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

test("residency-starts-not-stated-and-HR-records-it", async ({ page }) => {
  await page.goto("/#/residency");
  await expect(page.getByRole("heading", { level: 1,
    name: "Data residency" })).toBeVisible();
  await expect(page.getByText(/It does not move data and it is not a/))
    .toBeVisible();
  await expect(page.getByText(/demonstration host is not for client data/))
    .toBeVisible();
  await expect(page.getByText("Not stated").first()).toBeVisible();
  await expect(page.getByText("No changes yet.")).toBeVisible();
  await clean(page);

  await page.getByLabel("Where the company says its data is kept")
    .selectOption("client-server");
  await page.getByLabel(/Where it runs/).fill("A rack in our head office");
  await page.getByRole("button", { name: "Record the setting" }).click();
  await expect(page.getByText("A rack in our head office").first())
    .toBeVisible();
  await expect(page.getByText(/recorded: On the company's own server/))
    .toBeVisible();

  await page.getByLabel("Where the company says its data is kept")
    .selectOption("uae-hosting");
  await page.getByRole("button", { name: "Propose the change" }).click();
  await expect(page.getByRole("heading", { name: "Proposed change" }))
    .toBeVisible();
  await expect(page.getByText(/After the first time/)).toHaveCount(0);
  await page.getByRole("button", { name: "Withdraw the proposal" }).click();
  await expect(page.getByRole("heading", { name: "Proposed change" }))
    .toHaveCount(0);
  await clean(page);
});

test("residency-GM-books-a-proposal", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is desktop only");
  await page.goto("/#/residency");
  await page.getByLabel("Where the company says its data is kept")
    .selectOption("uae-hosting");
  await page.getByRole("button", { name: "Record the setting" }).click();
  await page.getByLabel("Where the company says its data is kept")
    .selectOption("client-server");
  await page.getByRole("button", { name: "Propose the change" }).click();
  await asRole(page, "General manager");
  await go(page, "#/residency");
  await page.getByRole("button", { name: "Book the change" }).click();
  await expect(page.getByText(/booked: On the company's own server/))
    .toBeVisible();
  await asRole(page, "IT manager");
  await go(page, "#/residency");
  await expect(page.getByText(/You can read this setting/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Record the change" }))
    .toHaveCount(0);
  await clean(page);
});
