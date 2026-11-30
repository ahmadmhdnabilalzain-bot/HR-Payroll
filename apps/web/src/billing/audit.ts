import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { hoursOf } from "./calc";
import { projectOf } from "./select";
import { draftId, isSigned, standing, type BillingAction }
  from "./state";

/**
 * One audit line for each billing action: who did what to which
 * project, person and month, with hours. Never an amount (the trail is
 * read by roles that may not see pay). Handing a record to finance says
 * in so many words that nothing was posted. Called with the state from
 * before the action, so a step the reducer would ignore writes nothing.
 */
export function billingAudit(a: BillingAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s, d } = c;
  const name = (id: string): string => d.employee(id).name.en;
  const proj = (id: string): string => projectOf(id)?.name.en ?? id;
  const sub = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  const draftOf = (id: string) => s.billDrafts.find((x) => x.id === id);
  switch (a.type) {
    case "bill-log": {
      const e = a.entry;
      if (e.minutes <= 0 || isSigned(s, `${e.employeeId}|` +
        e.date.slice(0, 7))) return null;
      return make("time.project-hours-logged", "time",
        { ...sub("project", e.projectId, proj(e.projectId)),
          personId: e.employeeId },
        `${who} logged ${hoursOf(e.minutes)} h on ${proj(e.projectId)} ` +
        `for ${name(e.employeeId)} on ${e.date}, ` +
        `${e.billable ? "billable" : "not billable"}.`);
    }
    case "bill-unlog": {
      const e = s.billLogs.find((x) => x.id === a.id);
      return e === undefined ? null : make("time.project-hours-removed",
        "time", { ...sub("project", e.projectId, proj(e.projectId)),
          personId: e.employeeId },
        `${who} took back ${hoursOf(e.minutes)} h on ` +
        `${proj(e.projectId)} for ${name(e.employeeId)} on ${e.date}.`);
    }
    case "bill-sign": {
      if (isSigned(s, a.key)) return null;
      const [id = "", month = ""] = a.key.split("|");
      return make("time.project-hours-signed", "time",
        { ...sub("timesheet", a.key, `${name(id)} ${month}`),
          personId: id },
        `${who} signed off the project hours of ${name(id)} for ` +
        `${month}.`);
    }
    case "bill-unsign": {
      if (!(a.key in s.billSigned)) return null;
      const [id = "", month = ""] = a.key.split("|");
      return make("time.project-hours-unsigned", "time",
        { ...sub("timesheet", a.key, `${name(id)} ${month}`),
          personId: id },
        `${who} took back the sign-off of the project hours of ` +
        `${name(id)} for ${month}.`);
    }
    case "bill-draft": {
      const x = a.draft;
      if (standing(s, x.project.id, x.period) !== undefined) return null;
      const id = draftId(s.billSeq);
      return make("time.invoice-draft-made", "time",
        sub("invoice-draft", id, id),
        `${who} made draft record ${id} for ${x.client.name}, ` +
        `${x.project.name}, ${x.period}: ${x.lines.length} lines. ` +
        "Nothing was posted.");
    }
    case "bill-hand": {
      const x = draftOf(a.id);
      return x === undefined || x.status !== "draft" ? null
        : make("time.invoice-draft-handed", "time",
          sub("invoice-draft", x.id, x.id),
          `${who} marked draft record ${x.id} (${x.client.name}, ` +
          `${x.project.name}, ${x.period}) as handed to finance. It ` +
          "posted nothing and raised no invoice.");
    }
    case "bill-withdraw": {
      const x = draftOf(a.id);
      return x === undefined || x.status === "withdrawn" ? null
        : make("time.invoice-draft-withdrawn", "time",
          sub("invoice-draft", x.id, x.id),
          `${who} withdrew draft record ${x.id} (${x.client.name}, ` +
          `${x.project.name}, ${x.period}).`);
    }
  }
}
