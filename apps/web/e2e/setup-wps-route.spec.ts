import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Setup: the salary file route (HR signs in by the config). */
test("setup-wps-route: choose, save, explain, audit, IT sees no way in",
  async ({ page }, info) => {
    test.skip(info.project.name === "phone", "role menu is an avatar");
    await page.goto("/#/setup/wps-route");
    await expect(page.getByRole("heading", { level: 1,
      name: "Salary file route" })).toBeVisible();

    // Every control is at least 44 px tall.
    for (const c of await page.getByRole("radio").all()) {
      const box = await c.locator("xpath=ancestor::label").boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
    const save = page.getByRole("button", { name: "Save route" });
    expect((await save.boundingBox())?.height ?? 0)
      .toBeGreaterThanOrEqual(44);
    await expect(save).toBeDisabled();

    // The explain drawer.
    await page.getByRole("button", { name: "Why this route" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByText("October pay run"))
      .toBeVisible();
    await page.keyboard.press("Escape");

    // A change: save it and see the log line.
    await page.getByRole("radio", { name: /^Not confirmed yet/ }).check();
    await save.click();
    await expect(page.getByText(/changed the route from .* to Not conf/))
      .toBeVisible();
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);

    // The IT manager reads the audit trail but has no way into the page.
    await page.locator("button[aria-haspopup=menu]").click();
    await page.getByRole("menuitemradio", { name: "IT manager" }).click();
    await page.goto("/#/reports/audit");
    await expect(page.getByText(/changed the salary file route from/)
      .first()).toBeVisible();
    await page.goto("/#/setup/wps-route");
    await expect(page.getByRole("heading", { level: 1,
      name: "Salary file route" })).toHaveCount(0);
  });

test("setup-wps-route: the page in Arabic", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("prefs",
    JSON.stringify({ lang: "ar", theme: null })));
  await page.goto("/#/setup/wps-route");
  await expect(page.getByRole("heading", { level: 1,
    name: "مسار ملف الرواتب" })).toBeVisible();
  await expect(page.getByRole("button", { name: "حفظ المسار" }))
    .toBeVisible();
});
