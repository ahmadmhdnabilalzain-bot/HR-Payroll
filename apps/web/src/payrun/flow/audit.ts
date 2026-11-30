import { layoutOf } from "@payroll/engine";
import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { salaryFile } from "../../tenant/say";
import type { RunFlowAction } from "./state";

/**
 * The audit line for each step of the pay run's chain and of the
 * pay file's life. Names and counts only: never an amount, an
 * account or a reference. Called with the state from before the
 * action, so a second issue attempt (the file already exists in that
 * state) is told apart from the first. A refused step writes nothing
 * because the reducer left the state as it was; the one refusal that is
 * kept, a second issue, is audited.
 */
const CHAIN_WORDS = { "hr-finance-gm": "HR prepares, Finance checks, the " +
  "General Manager signs off", "hr-gm": "HR prepares, the General " +
  "Manager signs off" } as const;

export function runFlowAudit(a: RunFlowAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who } = c;
  const run: AuditAddition["subject"] = { kind: "pay-run", id: "run",
    label: "The pay run" };
  const file = salaryFile();
  switch (a.type) {
    case "rf-chain": return make("pay.chain-changed", "pay",
      { kind: "setting", id: `chain-${a.which}`, label: a.which === "run"
        ? "Who signs off a pay run" : "Who signs off an Other payment" },
      `${who} changed the sign-off chain to: ${CHAIN_WORDS[a.chain]}.`);
    case "rf-check": return make(a.verdict === "checked"
      ? "pay.run-checked" : "pay.run-sent-back", "pay", run,
    a.verdict === "checked" ? `${who} checked the pay run for Finance.`
      : `${who} sent the pay run back to HR with a reason.`);
    case "rf-check-undo": return make("pay.run-check-undone", "pay", run,
      `${who} took back the Finance check of the pay run.`);
    case "rf-resubmit": return make("pay.run-resubmitted", "pay", run,
      `${who} sent the pay run to Finance again.`);
    case "rf-issue": return c.s.runFlow.file !== null
      ? make("pay.file-second-issue-refused", "pay", run,
        `${who} tried to issue a second ${file}; it was refused, the ` +
        `file ${c.s.runFlow.file.name} already exists.`)
      : make("pay.file-issued", "pay", run,
        `${who} issued the ${file}. It is not taken back; a change ` +
        "after this is a rectification.");
    case "rf-submit": return a.via === "demo"
      ? make("pay.file-demo-sent", "pay", run, `${who} sent the ${file} ` +
        "through the Demo channel. Nothing left the system; the funds " +
        `answer was ${a.demo?.funds ?? "not given"} by the demo rule.` +
        (a.demo?.layout === undefined ? "" : ` Written in ${layoutOf(
          a.demo.layout)?.name ?? "a demo layout"}.`))
      : make("pay.file-submitted", "pay", run,
        `${who} recorded where the ${file} went (${a.via}).`);
    case "rf-result": {
      const bad = a.lines.filter((l) => l.status === "rejected").length;
      return make("pay.file-result", "pay", run, `${who} ${a.source ===
        "demo" ? "read the Demo channel's answer for" : "recorded the " +
        "result of"} the ${file}: ${a.lines.length - bad} paid, ${bad} ` +
        "returned.");
    }
    case "rf-close": return make("pay.run-closed", "pay", run,
      `${who} closed the pay run.`);
  }
}
