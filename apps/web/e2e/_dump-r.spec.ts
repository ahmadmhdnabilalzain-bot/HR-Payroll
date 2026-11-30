import { writeFileSync } from "node:fs";
import { test, type Page } from "@playwright/test";
import { bareOf, visit } from "./blank-probe";
const ROLES = ["hr", "gm", "manager", "employee", "it", "finance_officer",
  "accountant", "pro_coordinator", "office_admin", "compliance_officer",
  "fleet_manager", "recruiter", "branch_manager", "auditor_readonly"];
const NAME: Record<string, RegExp> = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/ };
const ROUTES = (process.env["DUMP_ROUTES"] ?? "").split(",");
const OUT = process.env["DUMP_OUT"] ?? "/tmp/claude-0/dump";
async function start(page: Page, role: string) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  if (role === "hr") return;
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: NAME[role]! }).first()
    .click({ timeout: 5000 });
}
for (const role of ROLES.filter((r) => (process.env["ROLES"] ?? r).split(",").includes(r))) {
  test(`dump ${role}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "desktop");
    test.setTimeout(600_000);
    const out: unknown[] = [];
    await start(page, role);
    for (const h of ROUTES) {
      const v = await visit(page, h, true);
      const bare = bareOf(v);
      if (bare.length === 0) continue;
      const txt = await page.locator("main").innerText().catch(() => "");
      out.push({ role, h, bare, txt: txt.replace(/\s+/g, " ").slice(0, 200),
        body: v.base.body, empties: v.base.empties });
    }
    writeFileSync(`${OUT}-${role}.json`, JSON.stringify(out));
  });
}
