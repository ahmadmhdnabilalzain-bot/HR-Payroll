import { expect, type Page } from "@playwright/test";
import { GRANTS } from "../src/nav/seats";
import { grantSeatKeys } from "../../../scripts/ui-conformance-static.mjs";

export { grantSeatKeys };

/**
 * The four sales and service desk seats, found by their labels (nav/seats.ts).
 * They are offered at sign-in only while the "sales-seats" Setup switch is on
 * (off by default; the CRM module brings them). A walk of one of them turns
 * that switch on first, as HR; no other walk does, so the default story is
 * walked with the switch off.
 */
export const SALES_SEAT_KEYS: readonly string[] = GRANTS
  .filter((g) => /^(Sales|Service desk) /.test(g.label.en))
  .map((g) => g.id);

/** Turns "sales-seats" on from Feature switches, as HR. Idempotent. The
 * page must be signed in as HR; the caller picks the seat afterwards. */
export async function switchOnSalesSeats(page: Page): Promise<void> {
  await page.evaluate(() => { location.hash = "#/feature-switches"; });
  const row = page.locator('[data-feature="sales-seats"]');
  await expect(row).toBeVisible();
  const pressed = row.locator("button[aria-pressed]");
  if ((await pressed.getAttribute("aria-pressed")) !== "true") {
    await pressed.click();
  }
  await expect(pressed).toHaveAttribute("aria-pressed", "true");
}

/**
 * The role menu's name for a grant seat: its label (nav/seats.ts), as
 * the menu item starts with it ("Sales manager Rashid Al Falasi"). The
 * specs find the seats with grantSeatKeys() (route lists), so no seat is
 * named in a spec or in the audit.
 */
export function seatMenuName(id: string): RegExp {
  const g = GRANTS.find((x) => x.id === id);
  if (g === undefined) throw new Error(`no grant seat: ${id}`);
  return new RegExp(`^${g.label.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
}
