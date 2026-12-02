import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { probe } from "../../../scripts/ui-conformance-probe.mjs";
import { screens, seatScreens }
  from "../../../scripts/ui-conformance-static.mjs";
import { grantSeatKeys, seatMenuName, SALES_SEAT_KEYS,
  switchOnSalesSeats } from "./seat-menu";

/**
 * The D page template, live (LEDGER 24cr): every routed screen is
 * drawn at 1440 x 900 and measured by the audit's probe; a screen may
 * fail only what tests/unit/ui-conformance.baseline.json allows. The
 * unit test holds the committed audit result to the same baseline; this
 * spec catches a regression the moment it is built.
 */
interface Baseline { screens: Record<string, { checks: string[] }> }
const base = JSON.parse(readFileSync(join(import.meta.dirname, "..",
  "tests", "unit", "ui-conformance.baseline.json"), "utf8")) as Baseline;

const NAME: Record<string, RegExp> = {
  gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/,
  fleet_manager: /^Fleet manager/, recruiter: /^Recruiter/,
  branch_manager: /^Branch manager/, auditor_readonly: /^Auditor/,
};

async function settle(page: Page): Promise<void> {
  let last = "";
  let same = 0;
  for (let i = 0; i < 60 && same < 3; i++) {
    const sig = await page.evaluate(() => {
      const m = document.querySelector("main");
      return `${m?.innerText.length}|${m?.querySelectorAll("*").length}`;
    });
    same = sig === last ? same + 1 : 0;
    last = sig;
    await page.waitForTimeout(80);
  }
}

const bySeat = new Map<string, ReturnType<typeof screens>>();
for (const s of screens()) bySeat.set(s.seat, [...bySeat.get(s.seat) ?? [], s]);
/** The grant seats rank after the named seats, so `screens()` audits
 * them only where no named seat may open. Each is walked over every
 * screen it may open, signed in through the menu. */
for (const seat of grantSeatKeys()) {
  if (bySeat.has(seat)) throw new Error(`${seat} is audited twice`);
  bySeat.set(seat, seatScreens(seat));
}

for (const [seat, list] of bySeat) {
  test(`D template: ${seat} screens keep the checklist`,
    async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "measured at 1440");
      test.setTimeout(900_000);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto("/");
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      if (seat !== "hr") {
        // The sales and service desk seats are offered only with their
        // switch on: HR turns it on here, for these walks alone.
        if (SALES_SEAT_KEYS.includes(seat)) await switchOnSalesSeats(page);
        // A seat the menu does not offer is a defect: named at once.
        const who = NAME[seat] ?? seatMenuName(seat);
        await page.getByRole("button", { name: /Signed in as/ }).first()
          .click();
        await page.getByRole("menuitemradio", { name: who })
          .first().click({ timeout: 10_000 });
        await page.waitForTimeout(300);
      }
      const worse: string[] = [];
      for (const s of list) {
        await page.evaluate((h) => { location.hash = h; }, s.hash);
        await page.waitForTimeout(60);
        await settle(page);
        const r = await page.evaluate(probe);
        const allowed = base.screens[s.key]?.checks ?? [];
        for (const [id, ok] of Object.entries(r.checks)) {
          if (ok === false && !allowed.includes(id)) {
            worse.push(`${s.key}: ${id} ${r.detail[id]?.[0] ?? ""}`);
          }
        }
      }
      expect(worse).toEqual([]);
    });
}
