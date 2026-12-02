/**
 * One status per letter, read by every screen: the list row, the
 * record page, the document page and the employee's own request. The
 * status comes from the letter's record (its paper step, or its
 * catalogue request's chain and issue mark) and from nothing else, so
 * two screens can never show two statuses for one letter.
 *
 * The life of a letter: HR prepares it (draft). If its template needs
 * a signatory (a step by a role other than HR), HR sends it for
 * signature (for signature, waiting for that person). Once every step
 * is signed it is signed (ready to issue). HR issues it to the
 * employee (issued, on a date). Anyone may withdraw it until issued.
 * HR-only templates skip the signature: HR issues a draft directly.
 */
import type { Role } from "../../demo/state";

export type LetterState = "draft" | "for-signature" | "signed" | "issued"
  | "withdrawn";

export const LETTER_STATES: readonly LetterState[] = ["draft",
  "for-signature", "signed", "issued", "withdrawn"];

/** A paper letter's step word (the store), or its seeded base. */
export function paperLetterState(status: string): LetterState {
  switch (status) {
    case "pending": return "for-signature";
    case "signed": return "signed";
    case "issued": return "issued";
    case "withdrawn": return "withdrawn";
    default: return "draft";
  }
}

/**
 * A catalogue request as a letter. A chain that is ready but has no
 * issue mark is signed (ready to issue); HR's issue mark makes it
 * issued. A return sends it back to the requester as a draft; a decline
 * closes it as withdrawn.
 */
export function askLetterState(p: { state: string; issuedOn: string | null })
  : LetterState {
  if (p.state === "waiting") return "for-signature";
  if (p.state === "ready") return p.issuedOn === null ? "signed" : "issued";
  if (p.state === "withdrawn" || p.state === "declined") return "withdrawn";
  return "draft";
}

/** Does the template need someone other than HR to sign? */
export function needsSignatory(steps: readonly { role: string }[]): boolean {
  return steps.some((s) => s.role !== "hr");
}

export type LetterAction = "send" | "issue" | "sign" | "remind" |
  "withdraw" | "reopen";

export interface ActionFacts {
  state: LetterState;
  role: Role;
  needsSignatory: boolean;
  /** The viewer is the person whose signature is waiting now. */
  myTurn: boolean;
}

/**
 * What a viewer may do with a letter now, by status and seat. HR
 * prepares and issues; the signatory signs; nobody else acts. Who may
 * sign which template is the signing table's rule, not this one's.
 */
export function actionsFor(f: ActionFacts): LetterAction[] {
  // The employee asks and reads; never sends, signs, issues or reminds.
  if (f.role === "employee") return [];
  if (f.role === "hr") {
    switch (f.state) {
      case "draft": return f.needsSignatory ? ["send"] : ["issue"];
      case "for-signature": return ["remind", "withdraw"];
      case "signed": return ["issue"];
      case "withdrawn": return ["reopen"];
      case "issued": return [];
    }
  }
  return f.state === "for-signature" && f.myTurn ? ["sign"] : [];
}

/** Draft marking: a letter that is not issued never downloads final. */
export const isDraftLetter = (state: LetterState): boolean =>
  state !== "issued";

/** The one status word per state (English; screens take it from here). */
export const LETTER_WORD: Record<LetterState, string> = {
  draft: "Draft", "for-signature": "For signature", signed: "Signed",
  issued: "Issued", withdrawn: "Withdrawn",
};
