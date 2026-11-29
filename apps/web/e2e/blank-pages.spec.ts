import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { bareOf, visit, withBare, type Visit } from "./blank-probe";
import { allowed, allowedFor } from "./blank-allow";
import { leakRoutes } from "./leak-routes";
import { shardsOf } from "./shards";

/**
 * No blank pages (LEDGER 24v). Two modes over the demo bank's 14 seats:
 *
 * - report: `BLANK_OUT=<dir>` writes one JSON per seat and section with,
 *   for every route (and every filter chip or tab pressed on it), the
 *   rows, the text length, the empty-state lines and the zero figures.
 *   The written report is docs/verification/2026-11-29-blank-pages.md
 *   (made by `node scripts/blank-report.mjs <dir>`).
 * - ratchet (the default): every route, and every chip on it, must
 *   show something, unless `e2e/blank-allow.ts` lists it with a reason,
 *   and a listed route must still be blank. A new blank page fails here.
 *   One test, on a fresh page, for each section of each seat.
 *
 *   BLANK_OUT=/tmp/blank E2E_BASE_URL=http://localhost:4331 \
 *     pnpm exec playwright test e2e/blank-pages.spec.ts --project=desktop
 */
const ROLES = ["hr", "gm", "manager", "employee", "it", "finance_officer",
  "accountant", "pro_coordinator", "office_admin", "compliance_officer",
  "fleet_manager", "recruiter", "branch_manager",
  "auditor_readonly"] as const;
type Role = (typeof ROLES)[number];
const ROLE_NAME: Record<Role, RegExp> = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/,
};
const routes = leakRoutes();
const OUT = process.env["BLANK_OUT"];

async function start(page: Page, role: Role): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  if (role === "hr") return;
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: ROLE_NAME[role] }).first()
    .click({ timeout: 5000 });
}

const routeOf = (key: string): string => key.replace(/ \[.*\]$/, "");

for (const role of ROLES) {
  shardsOf(routes[role] ?? []).forEach((sh, n) => {
    test(`blank pages: ${role} [${sh.name}]`, async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "1440 x 900 only");
      test.setTimeout(900_000);
      await start(page, role);
      const all: Visit[] = [];
      for (const hash of sh.paths) all.push(await visit(page, hash, true));
      const bareKeys = all.flatMap(bareOf);
      if (OUT !== undefined) {
        mkdirSync(OUT, { recursive: true });
        writeFileSync(join(OUT, `${role}~${String(n)}.json`),
          JSON.stringify(withBare(all)));
        return;
      }
      const bare = bareKeys.filter((k) => !allowed(role, k));
      expect(bare, `${bare.length} blank, not in the allow-list`)
        .toEqual([]);
      // An entry that is no longer blank is stale: the list must shrink.
      const stale = allowedFor(role).map((a) => a.key).filter((k) =>
        sh.paths.includes(routeOf(k)) && !bareKeys.includes(k));
      expect(stale, "allow-list entries that are no longer blank")
        .toEqual([]);
    });
  });

  test(`blank pages: ${role} [bell]`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "1440 x 900 only");
    await start(page, role);
    await page.getByRole("button", { name: /^Notifications/ }).first()
      .click();
    const sheet = page.getByRole("dialog", { name: "Notifications" });
    await sheet.waitFor();
    const bell = await sheet.locator("li").count();
    if (OUT !== undefined) {
      mkdirSync(OUT, { recursive: true });
      writeFileSync(join(OUT, `${role}.bell.json`), JSON.stringify(bell));
      return;
    }
    expect(bell, "the bell is empty").toBeGreaterThan(0);
  });
}

/** Every person's profile: each part of the record has content. One
 * test (a fresh page) for each eight people. */
const VIEWS = ["", "/job", "/pay", "/documents", "/equipment", "/leave",
  "/requests", "/kpis", "/timeline"];
// The roster is 31 people, emp-001 to emp-031 (demo-data README).
const IDS = Array.from({ length: 31 }, (_, n) =>
  `emp-${String(n + 1).padStart(3, "0")}`);
for (let from = 0; from < IDS.length; from += 8) {
  const ids = IDS.slice(from, from + 8);
  test(`blank pages: profile tabs ${ids[0]} to ${ids.at(-1)} (HR)`,
    async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "1440 x 900 only");
      test.setTimeout(900_000);
      await start(page, "hr");
      const all: Visit[] = [];
      const wrong: string[] = [];
      for (const id of ids) {
        const tabs: string[] = [];
        for (const v of VIEWS) {
          all.push(await visit(page, `#/people/${id}${v}`, false));
          // An unknown view opens the Overview: the tab must be the
          // one asked.
          tabs.push(await page.locator("[data-profile-views] "
            + "[aria-current]").first().innerText({ timeout: 1000 })
            .catch(() => "none"));
        }
        if (new Set(tabs).size !== VIEWS.length) {
          wrong.push(`${id}: tabs ${tabs.join(" | ")}`);
        }
      }
      if (OUT !== undefined) {
        mkdirSync(OUT, { recursive: true });
        writeFileSync(join(OUT, `profiles-${String(from)}.json`),
          JSON.stringify(withBare(all)));
        writeFileSync(join(OUT, `profiles-${String(from)}.wrong.json`),
          JSON.stringify(wrong));
        return;
      }
      expect(wrong, "a profile address opened the wrong tab").toEqual([]);
      const bare = all.flatMap(bareOf).filter((k) => !allowed("hr", k));
      expect(bare, `${bare.length} blank profile tabs`).toEqual([]);
    });
}
