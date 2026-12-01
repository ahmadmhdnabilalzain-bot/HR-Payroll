import { expect, test, type Page } from "@playwright/test";

/**
 * Live reader sync (Demo connector), one walk on desktop and phone: off
 * by default behind the switch "Biometric reader sync"; IT switches it
 * on, registers and runs the Demo reader, sees the health tile; the
 * noon run fails and the Retry on its record works; the punch no one
 * matches waits on the devices match page, which HR opens.
 */
async function as(page: Page, who: string, hash: string): Promise<void> {
  // The demo story is written 300 ms after the last change.
  await page.waitForTimeout(400);
  await page.goto("/");
  // Wait for the first draw: until then the demo's "last load ok"
  // marker is still set, and the reload below would drop the story.
  await page.getByRole("banner").first().waitFor();
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.goto(`/#${hash}`);
  await page.reload();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

test("reader sync: switch on, run, fail, retry, match",
  async ({ page }) => {
    await as(page, "it", "/readers");
    await expect(h1(page)).toHaveText(
      "Biometric reader sync is switched off");
    await expect(page.getByText(/Demo connector/)).toBeVisible();
    await button(page, "Switch on biometric reader sync").click();

    await expect(h1(page)).toHaveText("Reader sync");
    await expect(page.getByTestId("rs-demo-note"))
      .toContainText("Demo connector");
    await button(page, "Register the Demo reader").click();
    await button(page, "Run the Demo reader").click();
    const tile = page.getByTestId("rs-health");
    await expect(tile).toBeVisible();
    await expect(tile.getByRole("heading", { name: "Reader health" }))
      .toBeVisible();
    await expect(page.getByTestId("rs-booked"))
      .toContainText(/Booked from reader: \d+/);

    // The noon run fails offline: the log shows it, its record retries.
    await button(page, "Run the Demo reader").click();
    await as(page, "it", "/readers/runs/rs-2");
    await expect(h1(page)).toContainText("Run rs-2");
    await button(page, "Retry").click();
    await expect(page.getByText("Tried again in run rs-3.")).toBeVisible();
    await as(page, "it", "/readers/runs/rs-3");
    await page.getByRole("tab", { name: /^Errors/ }).click();
    await expect(page.getByTestId("rs-errors"))
      .toContainText("no person code");

    // The punch no one holds waits on the devices match page for HR.
    await as(page, "hr", "/devices/match");
    await expect(page.getByTestId("dev-waiting")).toBeVisible();
    await expect(page.getByTestId("dev-waiting"))
      .toContainText(/Punches waiting: [1-9]/);
  });

test("the health tile is IT's alone; HR reads the same page",
  async ({ page }) => {
    await as(page, "it", "/readers");
    await button(page, "Switch on biometric reader sync").click();
    await expect(page.getByTestId("rs-health")).toBeVisible();
    await as(page, "hr", "/readers");
    await expect(h1(page)).toHaveText("Reader sync");
    await expect(page.getByTestId("rs-health")).toHaveCount(0);
    await as(page, "employee", "/readers");
    await expect(page.getByText("Reader sync", { exact: true }))
      .toHaveCount(0);
  });
