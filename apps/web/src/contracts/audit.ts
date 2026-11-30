import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { ContractsAction } from "./state";
import { contractOf } from "./world";

/**
 * The audit line for each step in Contracts: who did what to which
 * contract. It names the contract by its reference and title and never
 * holds a value or a party's contact detail. Sign-off is worded as an
 * internal sign-off record, never as an electronic signature. Called with
 * the state from before the action.
 */
export function contractsAudit(a: ContractsAction, c: AuditCtx):
  AuditAddition | null {
  const p = c.s.contracts;
  const { make, who } = c;
  const row = (id: string): { ref: string; title: string } => {
    const k = contractOf(p, id);
    return { ref: k?.ref ?? "a contract", title: k?.titleEn ?? "" };
  };
  const sub = (id: string): AuditAddition["subject"] => ({
    kind: "contract", id, label: `Contract ${row(id).ref}` });
  const line = (code: string, id: string, text: string): AuditAddition =>
    make(`people.contract-${code}`, "people", sub(id), `${who} ${text}`);
  const ref = (id: string): string => row(id).ref;
  switch (a.type) {
    case "con-save": return a.id === "" ? make("people.contract-created",
      "people", { kind: "contract", id: "new",
        label: `Contract ${a.fields.titleEn}` }, `${who} added a contract` +
      `: ${a.fields.titleEn} (${a.fields.kind}).`)
      : line("edited", a.id, `changed the details of ${ref(a.id)}.`);
    case "con-send": return line("sent", a.id, `sent ${ref(a.id)} for ` +
      "review. It is an internal sign-off record, not an electronic " +
      "signature.");
    case "con-signoff": return line("signed-off", a.id, `signed off a ` +
      `step of ${ref(a.id)} in the internal sign-off record.`);
    case "con-decline": return line("declined", a.id, `declined ` +
      `${ref(a.id)} at a sign-off step, with a reason.`);
    case "con-reopen": return line("reopened", a.id, `reopened ` +
      `${ref(a.id)} as a draft.`);
    case "con-renew": return line("renewed", a.id, `renewed ` +
      `${ref(a.id)} as a new version with a new term. The first ` +
      "version stays on record.");
    case "con-end": return line("ended", a.id, `ended ${ref(a.id)}, ` +
      "with a reason.");
    case "con-ob-add": return line("ob-added", a.contractId, `added an ` +
      `obligation to ${ref(a.contractId)}: ${a.title}.`);
    case "con-ob-done": case "con-ob-reopen": {
      const o = p.obligations.find((x) => x.id === a.id);
      return line(a.type === "con-ob-done" ? "ob-done" : "ob-reopened",
        o?.contractId ?? "", `${a.type === "con-ob-done" ? "marked done"
          : "reopened"} an obligation of ${ref(o?.contractId ?? "")}.`);
    }
    case "con-doc-add": return line("doc-added", a.contractId, `kept a ` +
      `document with ${ref(a.contractId)}: ${a.name}.`);
    case "con-doc-remove": {
      const x = p.attachments.find((y) => y.id === a.id);
      return line("doc-removed", x?.contractId ?? "", `took a document ` +
        `off ${ref(x?.contractId ?? "")}.`);
    }
    case "con-link-add": return line("link-added", a.contractId, `linked ` +
      `${ref(a.contractId)} to a ${a.kind} record: ${a.text}.`);
    case "con-link-remove": {
      const x = p.links.find((y) => y.id === a.id);
      return line("link-removed", x?.contractId ?? "", `removed a link ` +
        `from ${ref(x?.contractId ?? "")}.`);
    }
    case "con-setting": return make("setup.contract-settings", "setup",
      { kind: "contract-settings", id: "contracts",
        label: "Contract reminders" }, `${who} changed the contract ` +
      "reminder settings.");
  }
}
