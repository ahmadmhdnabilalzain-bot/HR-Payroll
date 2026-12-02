import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import { asksOf } from "./model";
import type { GexAction } from "./state";

/**
 * The audit line for a step of the journal export. Who did what, and
 * for an export the layout, the period, the record count and the file's
 * hash. Never an amount: the trail is read by roles that may not see
 * pay, and the totals live in the export log, which they cannot open.
 * Called with the state from before the action.
 */
export function gexAudit(a: GexAction, c: AuditCtx): AuditAddition | null {
  const { make, who, s } = c;
  const e = a.event;
  const subject = (id: string, label: string): AuditAddition["subject"] =>
    ({ kind: "ledger", id, label });
  switch (e.kind) {
    case "ask": return make("setup.accounts-change-asked", "setup",
      subject(String(s.nextGex), "Account mapping"),
      `${who} asked to ${e.change.kind === "chart"
        ? "replace the client's chart of accounts"
        : e.change.client === null ? "remove a mapped account"
          : "map an account"} with a reason; it waits for a second ` +
        "person.");
    case "decide": {
      const ask = asksOf(s.gexLog).find((x) => x.seq === e.of);
      return make(e.verdict === "sign" ? "setup.accounts-change-signed"
        : "setup.accounts-change-declined", "setup",
      subject(String(e.of), "Account mapping"),
      `${who} ${e.verdict === "sign" ? "signed off" : "declined"} ` +
        `${ask?.change.kind === "chart" ? "a chart replacement"
          : "an account mapping change"}.` +
        (e.verdict === "decline" ? " A reason was given." : ""));
    }
    case "export": return make("pay.journals-exported", "pay",
      subject(e.hash.slice(0, 12), "Journal export"),
      `${who} exported journals: layout ${e.layout}, ${e.from} to ` +
        `${e.to}, ${e.records} records, file ${e.format}, hash ` +
        `${e.hash.slice(0, 16)}. The books were not changed.`);
  }
}
