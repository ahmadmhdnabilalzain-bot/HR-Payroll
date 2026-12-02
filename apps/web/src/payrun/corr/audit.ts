import type { AuditAddition } from "../../demo/audit-state";
import type { AuditCtx } from "../../kernel/define";
import { salaryFile } from "../../tenant/say";
import { nextStep } from "../flow/chain";
import { isLast, whyNotCreate, whyNotSign } from "./model";
import { seatOfSession } from "../flow/model";
import type { PayCorrAction } from "./state";

/**
 * The audit line for each action on a pay correction. Names and counts
 * only: never an amount, a reason or an account. Called with the state
 * from before the action, so a refused step writes nothing, and the one
 * refusal that is kept (the file already exists) is told apart.
 */
export function payCorrAudit(a: PayCorrAction, c: AuditCtx):
  AuditAddition | null {
  const { make, who, s } = c;
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "pay-correction", id, label: "A pay correction" });
  const seat = seatOfSession(s);
  const p = s.payCorr;
  if (a.type === "pc-create") {
    const why = whyNotCreate({ seat, signedOff: a.signedOff,
      fileOut: a.fileOut, known: a.known, lines: a.lines,
      reason: a.reason });
    const id = `pcorr-${p.next}`;
    if (why === "CORRECTION_FILE_ISSUED") {
      return make("pay-correction.refused", "pay", subject(id),
        `${who} tried to change the ${salaryFile()} by a correction; it ` +
        "was refused because the file already exists. Nothing is recalled: " +
        "a change now is a rectification or a deduction in next month.");
    }
    return why !== null || s.readOnly ? null
      : make("pay-correction.created", "pay", subject(id),
        `${who} prepared a pay correction with ${a.lines.length} ` +
        `line${a.lines.length === 1 ? "" : "s"}. The run is not changed.`);
  }
  const x = p.items.find((i) => i.id === a.id);
  if (x === undefined || s.readOnly) return null;
  const sub = subject(x.id);
  if (a.type === "pc-sign") {
    const why = whyNotSign(x, { person: a.by, seat, signedOff: a.signedOff,
      fileOut: a.fileOut, code: a.code });
    const step = nextStep(x.signs);
    if (why === "CORRECTION_FILE_ISSUED") {
      return make("pay-correction.refused", "pay", sub,
        `${who} tried to sign off a correction that changes the ` +
        `${salaryFile()}; it was refused because the file already exists.`);
    }
    if (why !== null || step === null) return null;
    return isLast(x, step)
      ? make("pay-correction.signed-off", "pay", sub,
        `${who} signed off the pay correction with a recent code. Its ` +
        "effects are recorded; the run is not changed.")
      : make("pay-correction.step-signed", "pay", sub,
        `${who} signed step ${step + 1} of ${x.signs.length} of a pay ` +
        "correction.");
  }
  if (x.status !== "draft") return null;
  return a.type === "pc-decline"
    ? seat === null ? null : make("pay-correction.declined", "pay", sub,
      `${who} declined a pay correction. A reason was given.`)
    : x.signs[0]?.by === a.by || seat === "gm"
      ? make("pay-correction.voided", "pay", sub,
        `${who} voided a draft pay correction.`) : null;
}
