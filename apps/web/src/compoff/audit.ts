import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { CompOffAction } from "./state";
import { idOf } from "./state";

/**
 * One audit line for each comp-off action. A line names the person and
 * the request by its own number and the days; never the reason text.
 * Called with the state from before the action.
 */
export function compOffAudit(a: CompOffAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s, d } = c;
  const name = (id: string): string => d.employee(id).name.en;
  const emp = (id: string): AuditAddition["subject"] => ({ kind:
    "employee", id, label: name(id), personId: id });
  const days = (h: number): string => `${h / 2} ${h === 2 ? "day" : "days"}`;
  const req = (id: string) => s.compOff.requests.find((r) => r.id === id);
  switch (a.type) {
    case "co-work":
      return make("time.comp-off-work-added", "time", emp(a.employeeId),
        `${who} added work on ${a.date} for ${name(a.employeeId)}, from ` +
        `${a.inTime} to ${a.outTime}, for comp-off.`);
    case "co-ask":
      return make("time.comp-off-asked", "time", { kind: "comp-off",
        id: idOf(s.compOff.seq), label: `Comp-off ${idOf(s.compOff.seq)}`,
        personId: a.employeeId }, `${who} asked for ${days(a.halves)} of ` +
        `comp-off on ${a.date}. It waits for sign-off.`);
    case "co-rule":
      return make("time.comp-off-rule", "setup", { kind: "setting",
        id: "comp-off", label: "Comp-off rule" }, `${who} set comp-off ` +
        `to lapse ${a.validDays} days after the day worked, for days ` +
        "worked from now on.");
    default: {
      const r = req(a.id);
      if (r === undefined) return null;
      const subject = { kind: "comp-off", id: r.id,
        label: `Comp-off ${r.id}`, personId: r.employeeId };
      const of = `the comp-off request ${r.id} of ${name(r.employeeId)}`;
      switch (a.type) {
        case "co-sign": return make("time.comp-off-signed", "time",
          subject, `${who} signed off ${of}. ${days(r.halves)} are taken ` +
          "from the balance.");
        case "co-decline": return make("time.comp-off-declined", "time",
          subject, `${who} declined ${of} with a reason.`);
        case "co-undo": return make("time.comp-off-undone", "time",
          subject, `${who} took back their decision on ${of}.`);
        case "co-withdraw": return make("time.comp-off-withdrawn", "time",
          subject, `${who} withdrew ${of}.`);
      }
    }
  }
}
