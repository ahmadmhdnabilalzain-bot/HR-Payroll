import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { VerifyLinkAction } from "./state";
import { auditEn } from "./words";

/**
 * One audit line per step. It names the order, never the person's name,
 * the consent note, a result or a reason.
 */
export function verifyLinkAudit(a: VerifyLinkAction, c: AuditCtx)
  : AuditAddition | null {
  const { make, who } = c;
  const subject = (id: string) => ({ kind: "verification-order", id,
    label: "Background check order" });
  const line = (code: string, id: string, text: string): AuditAddition =>
    make(`people.verifylink-${code}`, "people", subject(id),
      `${who} ${text}.`);
  switch (a.type) {
    case "verifyorders-open":
      return line("opened", "new", auditEn("audit.opened"));
    case "verifyorders-consent":
      return line("consent", a.orderId, auditEn("audit.consent"));
    case "verifyorders-checks":
      return line("checks", a.orderId, auditEn("audit.checks"));
    case "verifyorders-doc":
      return line(`document-${a.step}`, a.orderId,
        auditEn("audit.document", { step: a.step }));
    case "verifyorders-send":
      return line("sent", a.orderId, auditEn("audit.sent"));
    case "verifyorders-collect":
      return line("collected", a.orderId, auditEn("audit.collected"));
    case "verifyorders-decide":
      return line(a.verdict === "clear" ? "cleared" : "held", a.orderId,
        auditEn(a.verdict === "clear" ? "audit.cleared" : "audit.held"));
    case "verifyorders-undo":
      return line("undone", a.orderId, auditEn("audit.undone"));
  }
}
