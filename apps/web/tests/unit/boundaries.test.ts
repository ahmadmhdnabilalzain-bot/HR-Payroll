import { describe, expect, it } from "vitest";
import { filesUnder, readWeb } from "../helpers/files";

const SRC = filesUnder("src", [".ts", ".tsx"]);
const CONTRACT = "src/api/contract.ts";

const importsOf = (file: string): string[] =>
  [...readWeb(file).matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1] ?? "");

const filesImporting = (re: RegExp): string[] =>
  SRC.filter((f) => importsOf(f).some((i) => re.test(i)));

describe("boundaries", () => {
  it("contract-imported-once", () => {
    expect(filesImporting(/^@payroll\/contract/)).toEqual([CONTRACT]);
  });

  it("wps-only-in-mock", () => {
    const outside = filesImporting(/^@payroll\/wps/)
      .filter((f) => !f.startsWith("src/api/mock/"));
    expect(outside).toEqual([]);
  });

  it("no-other-workspace-imports", () => {
    const ok = new RegExp("^@payroll/(engine(/[a-z]+)?|wps|contract|ai|" +
      "demo-data(/[a-z0-9-]+)?|tenant|time-client/(clock|agent)|" +
      // The attendance device adapters (pure, src/devices only).
      "time-client/devices)$");
    // The error monitor (packages/monitor) is read by the monitor module
    // only (its pure parts; the SDK loads from init.ts alone).
    const monitor = /^@payroll\/monitor(\/browser)?$/;
    const bad = filesImporting(/^@payroll\//).filter((f) =>
      importsOf(f).some((i) => i.startsWith("@payroll/") && !ok.test(i) &&
        !(monitor.test(i) && f.startsWith("src/monitor/"))));
    expect(bad).toEqual([]);
  });

  it("demo-data-only-in-adapter", () => {
    // adapter.ts, plus the pay run's lazy detail chunk beside it, plus
    // people.ts (People and Time off), which only adapter.ts imports.
    // One path per line, sorted on compare, so builders adding a line
    // in parallel merge without conflicts.
    const allowed = [
      "src/demo/data/adapter.ts",
      "src/demo/data/board-types.ts",
      "src/demo/data/board.ts",
      "src/demo/data/checks-types.ts",
      "src/demo/data/checks.ts",
      "src/demo/data/clock-types.ts",
      "src/demo/data/clock.ts",
      "src/demo/data/docread-samples.ts",
      "src/demo/data/expiry-types.ts",
      "src/demo/data/expiry.ts",
      "src/demo/data/pro-types.ts",
      "src/demo/data/pro.ts",
      "src/demo/data/payroll-extras-types.ts",
      "src/demo/data/payroll-extras.ts",
      "src/demo/data/files-types.ts",
      "src/demo/data/files.ts",
      "src/demo/data/hiring-types.ts",
      "src/demo/data/hiring.ts",
      "src/demo/data/governance-types.ts",
      "src/demo/data/governance.ts",
      "src/demo/data/fleet-types.ts",
      "src/demo/data/fleet.ts",
      "src/demo/data/intel-ops-types.ts",
      "src/demo/data/intel-ops.ts",
      "src/demo/data/it-types.ts",
      "src/demo/data/it.ts",
      "src/demo/data/intel-workforce-types.ts",
      "src/demo/data/intel-workforce.ts",
      "src/demo/data/okr-types.ts",
      "src/demo/data/okr.ts",
      "src/demo/data/papers.ts",
      "src/demo/data/recon-types.ts",
      "src/demo/data/recon.ts",
      "src/demo/data/shifts-types.ts",
      "src/demo/data/shifts.ts",
      "src/demo/data/recruiting-types.ts",
      "src/demo/data/recruiting.ts",
      "src/demo/data/people.ts",
      "src/demo/data/run-detail.ts",
      "src/demo/data/run-explain.ts",
      "src/demo/data/run-figures.ts",
      "src/demo/data/time.ts",
      "src/pdf/engine/layout.ts",
      "src/reports/source.ts",
      "src/reports/source-explain.ts",
      "src/reports/cost/source.ts",
      "src/reports/planning/source.ts",
      "src/pay/variable/source.ts",
      "src/absence/engine.ts",
      "src/payfx/engine.ts",
      "src/payfx/attendance.ts",
      "src/pay/elements/people.ts",
      "src/reports/more/source.ts",
      "src/pay/more/source.ts",
      "src/intel/people/data.ts",
      "src/setup/more/source.ts",
      "src/setup/erp/source.ts",
      "src/setup/privacy/source.ts",
      "src/reports/inspection/data.ts",
      "src/setup/access/controls.ts",
      "src/setup/access/data.ts",
      "src/setup/structure/data.ts",
      "src/demo/data/safety-types.ts",
      "src/demo/data/safety.ts",
      "src/demo/data/talent-types.ts",
      "src/demo/data/talent.ts",
      "src/demo/data/team-types.ts",
      "src/demo/data/team.ts",
      "src/demo/data/moves-types.ts",
      "src/demo/data/moves.ts",
      "src/demo/data/home-types.ts",
      "src/demo/data/home.ts",
      "src/demo/data/finish-types.ts",
      "src/demo/data/finish.ts",
      "src/demo/data/more-types.ts",
      "src/demo/data/more.ts",
      "src/demo/data/pay.ts",
      "src/demo/data/requests-types.ts",
      "src/demo/data/referrals.ts",
      "src/demo/data/rule-change.ts",
      "src/demo/data/sandbox.ts",
      "src/demo/data/requests.ts",
      "src/demo/data/verify-types.ts",
      "src/demo/data/verify.ts",
      "src/demo/data/esign-types.ts",
      "src/demo/data/esign.ts",
      "src/demo/data/messages-types.ts",
      "src/demo/data/messages.ts",
      "src/demo/data/policies-types.ts",
      "src/demo/data/policies.ts",
      "src/demo/data/signing-types.ts",
      "src/demo/data/signing.ts",
      "src/demo/data/grades-types.ts",
      "src/demo/data/grades.ts",
      "src/demo/data/appraisal-rules.ts",
      "src/demo/data/appraisal-types.ts",
      "src/demo/data/appraisal.ts",
      "src/tenant/company.ts",
      "src/tenant/workforce.ts",
      "src/ux/people/DelegateBoard.tsx",
      "src/ux/people/audit.ts",
      "src/ux/people/board.ts",
      "src/ux/people/explain.ts",
      "src/ux/people/model.ts",
      "src/ux/people/state.ts",
      "src/commissions/source.ts",
      "src/regulated-roles/source.ts",
      "src/reports/builder/clock.ts",
      "src/desk/data.ts",
      "src/intel/pay/data.ts",
      "src/labour/data.ts",
      // Pension and DEWS outcomes (LEDGER 24cx), the subpath only.
      "src/pension/GccRecords.tsx",
      "src/pension/model.ts",
      "src/pension/state.ts",
      // DIFC leaver settlement lines, the same subpath.
      "src/settle-difc/model.ts",
      "src/workflow/asks-hook.ts",
      "src/payfx/dedbasis.ts",
      "src/payfx/midmonth.ts",
      "src/payfx/selpay-file.ts",
      "src/payrun/serverResult.ts",
    ];
    expect([...filesImporting(/^@payroll\/demo-data/)].sort())
      .toEqual([...allowed].sort());
  });

  it("money-wire-only-in-contract", () => {
    const bad = SRC.filter((f) => f !== CONTRACT)
      .filter((f) => /\b(parseAed|toWireMoney)\s*\(/.test(readWeb(f)));
    expect(bad).toEqual([]);
  });

  it("clock-only-in-main", () => {
    const bad = SRC.filter((f) => f !== "src/main.tsx")
      .filter((f) => /new Date\(\s*\)|Date\.now\(/.test(readWeb(f)));
    expect(bad).toEqual([]);
  });
});
