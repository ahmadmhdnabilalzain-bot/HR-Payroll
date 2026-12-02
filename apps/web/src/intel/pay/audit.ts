import type { AuditAddition } from "../../demo/audit-state";
import type { DemoData } from "../../demo/data/types";
import type { IpAction, IpDraftEvent } from "../../demo/intel-pay-state";
import type { DemoState } from "../../demo/state";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

const SUBJECT = (id: string, label: string): AuditAddition["subject"] =>
  ({ kind: "intel-pay", id, label });

/**
 * The audit trail line for a step of the pay intelligence module: who
 * did what. Never an amount, an IBAN or a person's pay: the trail is
 * read by roles that may not see pay (IT reads it). An undo is its own
 * line (the trail is append only).
 */
export function ipAudit(a: IpAction, s: DemoState, _d: DemoData,
  make: Make, who: string): AuditAddition | null {
  if (a.type === "ip-unlog") {
    const e = s.ipLog.find((x) => x.seq === a.seq);
    return e === undefined ? null : make("pay.intel-step-undone", "pay",
      SUBJECT(String(e.seq), "Pay intelligence"),
      `${who} took back a pay intelligence step.`);
  }
  const e: IpDraftEvent = a.event;
  const line = (action: string, label: string, text: string)
    : AuditAddition => make(`pay.intel-${action}`, "pay",
    SUBJECT(String(s.nextIp), label), `${who} ${text}`);
  switch (e.kind) {
    case "setting": return line("setting", "Pay intelligence setting",
      `changed the setting "${e.change.key}".`);
    case "leaver": return line("leaver", "Planned leaver",
      "entered a planned leaver for the forecast.");
    case "earmark": return line("earmark", "Earmark proposal",
      "proposed an earmark for the end-of-service liability (no money " +
        "moves).");
    case "earmark-decision": return line("earmark-decision",
      "Earmark proposal", `${e.verdict === "signed" ? "signed off"
        : "declined"} an earmark proposal.` +
        (e.verdict === "declined" ? " A reason was given." : ""));
    case "wps-note": return line("wps-note", "Bank rule note",
      "entered a bank rule note with its source.");
    case "wps-fix": return line("wps-fix", "File fix",
      "applied a proposed fix to the copy of the file.");
    case "wps-sample": return line("wps-sample", "File check",
      e.active ? "loaded the sample file with faults."
        : "went back to the real file.");
    case "hb-paid": return line("hb-paid", "Client payment",
      "recorded that a client paid.");
    case "hb-release": return line("hb-release", "Commission release",
      "signed off a commission release.");
    case "hb-cancel": return line("hb-cancel", "Cancelled sale",
      "recorded a cancelled sale.");
    case "finding-task": return line("finding-task", "Recurring charge",
      "made a task from a finding.");
    case "finding-dismiss": return line("finding-dismiss",
      "Recurring charge", "dismissed a finding with a reason.");
    case "slider": return line("slider", "Compensation proposal",
      "drafted a compensation proposal.");
    case "slider-agree": return line("slider-agree",
      "Compensation proposal", "recorded the employee's agreement.");
    case "slider-sign": return line("slider-sign", "Compensation proposal",
      `${e.verdict === "signed" ? "signed off" : "declined"} a ` +
        "compensation proposal." +
        (e.verdict === "declined" ? " A reason was given." : ""));
    case "dep-claim": return line("dep-claim", "Allowance claim",
      "recorded an allowance claim.");
    case "dep-renewal": return line("dep-renewal", "Dependant renewal",
      "started a dependant's renewal task.");
    case "rate": return line("rate", "Per-diem rate",
      "entered a per-diem rate with its source.");
    case "travel-settle": return line("travel-settle", "Travel settlement",
      "settled a business trip into an expense draft.");
  }
}
