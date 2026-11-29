import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The barrel (`src/index.ts`) is frozen: it lists every data file that
 * existed when modules began to register themselves (plus the intelligence
 * files that arrived with the session-branch merge). A new data file is
 * imported by its own path (`@payroll/demo-data/<file>`, a subpath
 * export), so adding one never edits the barrel and never collides with
 * another agent's line there.
 */
const FROZEN = [
  "types", "calendar", "fake-ids", "rng", "roster", "pay-inputs", "pension",
  "payroll", "leave", "company", "selectors", "summaries", "notes",
  "settlement", "issues", "iban-fix", "display", "explain", "serialize",
  "labels", "pay", "time", "papers", "wp7", "wp9", "wp3", "wp2", "wp10",
  "wpd-structure", "wpd-templates", "grades", "wpd-cost", "wpd-talent",
  "wpe-safety", "wpe-requests", "wpe-expiry", "wpe-gov-letters",
  "wpe-waiting", "wpe-policies", "wpe-exit-files", "wpe-brief", "wpe-exit",
  "wpe-connect", "wpe-prior", "wpe-payroll-extras", "wpe-more", "wpe-erp",
  "wpe-privacy", "wpe-verify", "wpe-rule-change", "wpe-planning",
  "wpe-audit", "wpe-time-finish", "wpe-esign", "wpe-bonus", "wpe-commission",
  "wpe-checks", "wpe-sandbox", "clock", "wpe-referrals", "wpe-hiring",
  "wpf-signing", "wpg-it", "wpg-fleet", "wpg-fleet-lines", "docread-samples",
  "home-board", "work-today", "wpe-messages", "recon", "recon-match",
  "wpf-pro", "appraisal", "appraisal-logic", "appraisal-seed", "shifts-core",
  "shifts-rules", "shifts-cover", "shifts-seed", "shifts-pay",
  "wpr-recruiting", "okr", "intel-workforce", "intel-governance",
  "intel-people", "intel-people-seed", "intel-ops", "intel-pay-liability",
  "intel-pay-holdback", "intel-pay-wps", "intel-pay-slider",
  "intel-pay-dependants", "intel-pay-recurring", "intel-pay-lattice",
  "intel-pay-travel"];

const SRC = join(import.meta.dirname, "..", "src");

describe("the demo-data barrel", () => {
  it("is frozen: no data file is added to it", () => {
    const text = readFileSync(join(SRC, "index.ts"), "utf8");
    const listed = [...text.matchAll(/^export \* from "\.\/([^"]+)";/gm)]
      .map((m) => m[1]);
    expect(listed).toEqual(FROZEN);
  });

  it("every frozen entry is a file, and each is a subpath export", () => {
    for (const f of FROZEN) expect(existsSync(join(SRC, `${f}.ts`)), f)
      .toBe(true);
    const pkg = JSON.parse(readFileSync(join(SRC, "..", "package.json"),
      "utf8")) as { exports: Record<string, string> };
    expect(pkg.exports["./*"]).toBe("./src/*.ts");
  });

  it("a data file is reachable by its own path", async () => {
    const okr = await import("@payroll/demo-data/okr");
    expect(typeof okr).toBe("object");
  });
});
