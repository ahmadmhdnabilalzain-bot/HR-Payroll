import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import type { BgCheckAction } from "./state";

/** The line's words when a hold or a decline was given a reason. */
const GIVEN = " A reason was given.";

/**
 * One audit line per step. It names the case or the setting, never a
 * candidate's name, contact detail, result or reason.
 */
export function verifyAudit(a: BgCheckAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const caseSubject = (id: string) => ({ kind: "verification-case", id,
    label: "Background check case" });
  const set = { kind: "verification-settings", id: "verify",
    label: "Background check settings" };
  const line = (code: string, id: string, text: string): AuditAddition =>
    make(`people.verify-${code}`, "people", caseSubject(id),
      `${who} ${text}`);
  switch (a.type) {
    case "verify-open":
      return line("opened", "new", "opened a background check case.");
    case "verify-consent":
      return line("consent", a.caseId, "recorded the candidate's consent.");
    case "verify-start":
      return line("started", a.caseId, "started a background check case.");
    case "verify-doc":
      return line(`document-${a.step}`, a.caseId,
        `marked a document ${a.step}.`);
    case "verify-send":
      return line("sent", a.caseId, "sent a case to the Demo provider.");
    case "verify-result":
      return line("result", a.caseId, "entered a Demo result.");
    case "verify-decide":
      return line(a.verdict === "cleared" ? "cleared" : "held", a.caseId,
        a.verdict === "cleared" ? "recorded cleared to proceed."
          : "recorded a hold." + GIVEN);
    case "verify-signoff":
      return line(a.verdict === "signed" ? "hold-signed" : "hold-declined",
        a.caseId, a.verdict === "signed" ? "signed off a hold."
          : "declined a hold." + GIVEN);
    case "verify-close":
      return line("closed", a.caseId, "closed a case.");
    case "verify-undo":
      return line("undone", a.caseId, "took back the latest step.");
    case "verify-retention":
      return make("setup.verify-retention-set", "setup", set,
        `${who} changed how long a closed case is kept.`);
    case "verify-type-on":
      return make("setup.verify-type-toggled", "setup", set,
        `${who} ${a.on ? "turned on" : "turned off"} a check type.`);
    case "verify-type-add":
      return make("setup.verify-type-added", "setup", set,
        `${who} added a check type.`);
  }
}
