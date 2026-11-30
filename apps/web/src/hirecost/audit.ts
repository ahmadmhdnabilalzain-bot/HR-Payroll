import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { HireCostAction } from "./state";

/**
 * The audit line for every action here. The trail is read by roles
 * that see no pay, so a line names the kind of step and a record id
 * only: never an amount, a person's name, a nationality or a typed
 * reason.
 */
export function hireCostAudit(a: HireCostAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const to = (kind: string, id: string, label: string) =>
    ({ kind, id, label });
  switch (a.op) {
    case "cost-add":
      return make("people.hire-cost-added", "people",
        to("hire-cost", `hc-${s.hireCost.seq}`, "A cost of hire record"),
        `${who} added a cost of hire record to a requisition.`);
    case "cost-void":
      return make("people.hire-cost-voided", "people",
        to("hire-cost", a.id, "A cost of hire record"),
        `${who} voided a cost of hire record, with a reason. It stays ` +
        "on file.");
    case "hourly":
      return make("setup.hire-cost-hourly-set", "setup",
        to("setting", "hire-cost-hourly", "Interview hourly cost"),
        `${who} changed the company's hourly cost of interview time.`);
    case "export":
      return make("people.hire-cost-exported", "people",
        to("report", "hire-cost-report", "Cost per hire report"),
        `${who} downloaded the cost per hire report as a PDF.`);
    case "emir-plan":
      return make("people.hire-emirati-plan", "people",
        to("requisition", a.reqKey, "A requisition"),
        `${who} ${a.planned ? "marked a post as planned for an Emirati"
          : "took back the Emirati plan of a post"}, with a reason.`);
    case "retention":
      return make("setup.candidate-retention-set", "setup",
        to("setting", "candidate-retention", "Candidate data retention"),
        `${who} ${a.months === null ? "cleared" : "changed"} the ` +
        "company's candidate data retention period.");
    case "review": {
      const what = a.decision === "reviewed"
        ? "marked a candidate's data as reviewed"
        : a.decision === "keep"
          ? "chose to keep a candidate's data, with a reason"
          : "recorded an erasure request for a candidate's data, for " +
            "the owner process";
      return make(`people.candidate-retention-${a.decision}`, "people",
        to("candidate", a.candId, "A candidate"),
        `${who} ${what}. Nothing was deleted.`);
    }
  }
}
