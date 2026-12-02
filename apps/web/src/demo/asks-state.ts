import type { Fils } from "@payroll/engine";
import type {
  AskField,
  ChainStep,
  Letterhead,
  RequestTemplate,
  RequestTypeId,
  SignStepRule,
} from "./data/signing-types";
import { cleanReason, isDeclineReason } from "./decline-reason";
import type { Role } from "./state";
import { codePrefix } from "../tenant/workforce";
import type { WfRoute } from "../workflow/types";

/**
 * The request catalogue during the demo (owner's verdict, items 10 to
 * 11b): requests sent from a template, each with its signing chain
 * frozen at sending (a later Setup edit never re-routes a request in
 * flight); every step's decision; prints of a ready letter; edits to
 * the who-signs table and to templates. Append only: an undo is its own
 * entry, so the history and the audit trail keep everything.
 */
/** An expense claim's own fields (the receipt stays with the person). */
export interface ClaimFields { kind: string; date: string; amount: Fils;
  note: string;
  /** The VAT shown on the receipt, when the person entered it. */
  vat?: Fils }

export interface Ask {
  id: string;
  templateId: string;
  /** The template's name and text as sent (frozen). */
  name: string;
  body: string;
  letterhead: Letterhead;
  showsPay: boolean;
  type: RequestTypeId;
  employeeId: string;
  choices: Partial<Record<AskField, string>>;
  addressee: string;
  chain: ChainStep[];
  workingDays: number;
  sentOn: string;
  /** Who sent it (the requester, or HR for them). */
  by: string;
  role: Role;
  reference: string;
  /** Set on an expense claim, which is not a letter. */
  claim?: ClaimFields;
  /** Set when a custom route (the workflow builder) chose the chain:
   * the route as sent, with skipped steps and their reasons. */
  wf?: WfRoute;
}

export type AskVerdict = "signed" | "returned" | "declined" | "resent" |
  "withdrawn" | "issued";

export interface AskMark {
  seq: number;
  askId: string;
  /** The chain step decided (0 for the requester's own resend). */
  order: number;
  verdict: AskVerdict;
  by: string;
  name: string;
  title: string;
  role: Role;
  on: string;
  comment: string | null;
}

export interface AskPrint { askId: string; by: string; on: string;
  seq: number }

export interface SigningEdit { seq: number; type: RequestTypeId;
  steps: SignStepRule[]; by: string; on: string; what: string }

export interface TemplateEdit { seq: number; template: RequestTemplate;
  by: string; on: string; what: string }

export interface AsksSlice {
  catAsks: Ask[];
  askMarks: AskMark[];
  askPrints: AskPrint[];
  signingEdits: SigningEdit[];
  templateEdits: TemplateEdit[];
  /** Counter for ids and seq: made in the reducer (StrictMode safe). */
  nextAsk: number;
}

export type AskDraft = Omit<Ask, "id" | "reference">;

export type AsksAction =
  | { type: "ask-new"; draft: AskDraft }
  | { type: "ask-mark"; mark: Omit<AskMark, "seq"> }
  | { type: "ask-unmark"; askId: string }
  | { type: "ask-print"; askId: string; by: string; on: string }
  | { type: "signing-edit"; edit: Omit<SigningEdit, "seq"> }
  | { type: "signing-undo"; requestType: RequestTypeId }
  | { type: "template-save"; edit: Omit<TemplateEdit, "seq"> }
  | { type: "template-undo"; id: string };

export const ASKS_INITIAL: AsksSlice = { catAsks: [], askMarks: [],
  askPrints: [], signingEdits: [], templateEdits: [], nextAsk: 1 };

export function reduceAsks<S extends AsksSlice>(s: S, a: AsksAction): S {
  const n = s.nextAsk;
  switch (a.type) {
    case "ask-new":
      return { ...s, catAsks: [{ ...a.draft, id: `ask-${n}`,
        reference: `${codePrefix()}-REQ-2026-${String(500 + n)
          .padStart(4, "0")}` },
      ...s.catAsks], nextAsk: n + 1 };
    case "ask-mark": {
      // An issue is made once: a second one is ignored (not appended).
      if (a.mark.verdict === "issued" && s.askMarks.some((m) =>
        m.askId === a.mark.askId && m.verdict === "issued")) return s;
      // A decline is recorded only with its reason, kept as the comment.
      if (a.mark.verdict === "declined") {
        if (!isDeclineReason(a.mark.comment)) return s;
        return { ...s, askMarks: [...s.askMarks, { ...a.mark,
          comment: cleanReason(a.mark.comment), seq: n }],
        nextAsk: n + 1 };
      }
      return { ...s, askMarks: [...s.askMarks, { ...a.mark, seq: n }],
        nextAsk: n + 1 };
    }
    case "ask-unmark": {
      const last = [...s.askMarks].reverse().find((m) =>
        m.askId === a.askId);
      return last === undefined ? s : { ...s,
        askMarks: s.askMarks.filter((m) => m !== last) };
    }
    case "ask-print":
      return { ...s, askPrints: [...s.askPrints, { askId: a.askId,
        by: a.by, on: a.on, seq: n }], nextAsk: n + 1 };
    case "signing-edit":
      return { ...s, signingEdits: [...s.signingEdits, { ...a.edit,
        seq: n }], nextAsk: n + 1 };
    case "signing-undo": {
      const last = [...s.signingEdits].reverse().find((e) =>
        e.type === a.requestType);
      return last === undefined ? s : { ...s,
        signingEdits: s.signingEdits.filter((e) => e !== last) };
    }
    case "template-save":
      return { ...s, templateEdits: [...s.templateEdits, { ...a.edit,
        seq: n }], nextAsk: n + 1 };
    case "template-undo": {
      const last = [...s.templateEdits].reverse().find((e) =>
        e.template.id === a.id);
      return last === undefined ? s : { ...s,
        templateEdits: s.templateEdits.filter((e) => e !== last) };
    }
  }
}
