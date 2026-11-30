import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const clean = async (page: import("@playwright/test").Page) => {
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.map((v) => v.id)).toEqual([]);
};

test("second-step-setting-and-pay-run-sign-off", async ({ page }, info) => {
  test.skip(info.project.name === "phone", "role menu is an avatar");
  await page.goto("/#/second-step");
  await expect(page.getByRole("heading", { level: 1,
    name: "Second step" })).toBeVisible();
  await expect(page.getByText(/not an authenticator and not a real/).first())
    .toBeVisible();
  await expect(page.getByText("No code has been asked for yet."))
    .toBeVisible();
  await clean(page);

  // HR turns it on; the change is kept in the list of changes.
  await page.getByRole("checkbox", { name: "Off", exact: true }).check();
  await expect(page.getByText(/Second step turned on/).first())
    .toBeVisible();

  // The General manager signs off the run: the code is asked for.
  await page.goto("/#/pay-run/fix");
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Enter IBAN" }).first().click();
    await page.getByRole("button", { name: "Fill from bank letter" })
      .click();
    await page.getByRole("button", { name: "Save and check" }).click();
    if (i === 0) {
      // The bank detail change asks for the code; a pass stays fresh.
      await expect(page.getByText("Demo test code")).toBeVisible();
      await page.getByRole("button", { name: "Use the test code" }).click();
      await page.getByRole("button", { name: "Check the code" }).click();
    }
    await expect(page.getByText("Demo test code")).toHaveCount(0);
  }
  await page.goto("/#/pay-run/approve");
  await page.getByRole("button", { name:
    /Demo: switch to Khalid Al Nuaimi/ }).click();
  await page.getByLabel(/I reviewed the changes/).check();
  await page.getByRole("button", { name: "Sign off pay run" }).click();
  await page.getByRole("button", { name: "Sign off anyway" }).click();
  await expect(page.getByText("Demo test code")).toBeVisible();
  await expect(page.getByText("Sign-off recorded")).toHaveCount(0);
  await page.getByRole("textbox", { name: "Code", exact: true }).fill("111111");
  await page.getByRole("button", { name: "Check the code" }).click();
  await expect(page.getByText(/That code is wrong. 2 tries left/))
    .toBeVisible();
  await clean(page);
  await page.getByRole("textbox", { name: "Code", exact: true }).fill("246810");
  await page.getByRole("button", { name: "Check the code" }).click();
  await expect(page.getByText("Sign-off recorded")).toBeVisible();

  // The log keeps the wrong code and the right one.
  await page.goto("/#/second-step");
  await expect(page.getByText(/Wrong code for Pay run sign-off/))
    .toBeVisible();
  await expect(page.getByText(/Code passed for Pay run sign-off/))
    .toBeVisible();
  await clean(page);
});

test("second-step-page-fits-a-phone", async ({ page }) => {
  await page.goto("/#/second-step");
  await expect(page.getByRole("heading", { level: 1,
    name: "Second step" })).toBeVisible();
  const wide = await page.evaluate(() => document.documentElement
    .scrollWidth > document.documentElement.clientWidth);
  expect(wide).toBe(false);
  await clean(page);
});
