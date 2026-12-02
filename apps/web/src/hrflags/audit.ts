import { audit, type AuditDef } from "../kernel/define";
import type { FlagsAction } from "./state";

/**
 * One audit line per action (24bk). Lines name the person and the day;
 * never the person's own words, a file name, an amount or an account.
 */
const TYPES: Record<FlagsAction["type"], true> = { "hrf-paypolicy": true,
  "hrf-short-reason": true, "hrf-short-decide": true };

export const flagsAudit = (): AuditDef => audit<FlagsAction>(TYPES,
  (a, c) => {
    const name = (id: string): string => c.d.employee(id).name.en;
    const emp = (id: string) => ({ kind: "employee", id,
      label: name(id), personId: id });
    switch (a.type) {
      case "hrf-paypolicy": return c.make("pay.pay-policy", "setup",
        { kind: "setting", id: "pay-policy", label: "Pay settings" },
        `${c.who} saved version ${c.s.payPolicy.length + 1} of the pay ` +
        "settings (payment account policy, cut-off day and what " +
        "changes pay).");
      case "hrf-short-reason": return c.make("time.short-reason", "time",
        emp(a.employeeId), `${c.who} wrote to HR about ${a.date} ` +
        "(below the standard hours).");
      case "hrf-short-decide": return c.make("time.short-decided", "time",
        emp(a.employeeId), `${c.who} marked ${a.date} of ` +
        `${name(a.employeeId)} as ${a.status === "justified"
          ? "justified" : "not justified"} (below the standard hours).` +
        (a.status === "not-justified" ? " A reason was given." : ""));
    }
  });
