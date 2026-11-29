import type { DueStatus, ExitRoute, Fils } from "@payroll/engine";
import type { DemoState } from "../demo/state";

/**
 * The settlement document (24cd, owner ruling 24cc). After a
 * resignation or an ending and the notice period, HR or PRO issues a
 * document that states the end-of-service pay, the leave cash-out and
 * every other due; the person signs it; only then does the cancellation
 * step open. One slice: the documents, each a snapshot of the figures
 * when it was issued (so what was signed is what stays on record), and
 * the sign-off or refusal made on it. A withdrawn document stays in the
 * list; the live one is the newest that is not withdrawn.
 */
export type LineKind = "gratuity" | "leave" | "dues" | "route" | "note";

/** A line of the document. Words come from the catalogue by `id`. */
export interface SettleLine {
  id: string;
  kind: LineKind;
  /** The amount, or null where nothing is worked out. */
  amount: Fils | null;
  /** "note" carries no status word (it is information). */
  status: DueStatus | "note";
  /** Which way the money goes: a line owed back is not in the total. */
  direction: "to-employee" | "from-employee" | "none";
  inTotal: boolean;
  /** HR's own words (other dues); otherwise empty. */
  text: string;
  basis: string;
}

export interface SettleSign {
  /** The person who signed, or HR recording the signed copy. */
  by: string;
  on: string;
  /** "typed": the person signed here; "recorded": HR holds the copy. */
  method: "typed" | "recorded";
  /** The name as typed (the signer's own), or HR's note. */
  typed: string;
}

export interface SettleRefusal {
  by: string;
  on: string;
  reason: string;
}

export interface SettleDoc {
  id: string;
  /** "SD-2026-0001". */
  reference: string;
  employeeId: string;
  route: ExitRoute;
  issuedBy: string;
  issuedOn: string;
  /** As shown on the settlement ("27 October 2026"). */
  lastDay: string;
  payBy: string;
  noticeDays: number;
  noticeServedDays: number;
  lines: SettleLine[];
  /** The total as issued: the settlement total plus the route's lines. */
  total: Fils;
  sign: SettleSign | null;
  refusal: SettleRefusal | null;
  withdrawn: boolean;
}

export interface ExitDocSlice {
  settleDocs: SettleDoc[];
  /** Counter for ids: made in the reducer (StrictMode safe). */
  nextSettleDoc: number;
}

export type SettleDraft = Omit<SettleDoc, "id" | "reference" | "sign" |
  "refusal" | "withdrawn">;

export type ExitDocAction =
  | { type: "settle-doc-issue"; draft: SettleDraft }
  | { type: "settle-doc-sign"; id: string; sign: SettleSign }
  | { type: "settle-doc-refuse"; id: string; refusal: SettleRefusal }
  | { type: "settle-doc-withdraw"; id: string }
  | { type: "settle-doc-undo"; id: string };

export const EXITDOC_INITIAL: ExitDocSlice = { settleDocs: [],
  nextSettleDoc: 1 };

/** "SD-2026-0001" from the counter (the year is the demo's own). */
export const referenceOf = (issuedOn: string, n: number): string =>
  `SD-${issuedOn.slice(0, 4)}-${String(n).padStart(4, "0")}`;

/** The live document for a person: the newest not withdrawn. */
export function liveDoc(s: Pick<DemoState, "settleDocs">,
  employeeId: string): SettleDoc | null {
  return [...s.settleDocs].reverse().find((d) =>
    d.employeeId === employeeId && !d.withdrawn) ?? null;
}

const open = (d: SettleDoc): boolean => d.sign === null && !d.withdrawn;

export function reduceExitDoc(s: DemoState, a: ExitDocAction): DemoState {
  const n = s.nextSettleDoc;
  const edit = (id: string, f: (d: SettleDoc) => SettleDoc): DemoState =>
    ({ ...s, settleDocs: s.settleDocs.map((d) => d.id === id ? f(d) : d) });
  const doc = s.settleDocs.find((d) => d.id === ("id" in a ? a.id : ""));
  switch (a.type) {
    case "settle-doc-issue":
      // One live document at a time: withdraw it first to issue again.
      if (liveDoc(s, a.draft.employeeId) !== null) return s;
      return { ...s, nextSettleDoc: n + 1, settleDocs: [...s.settleDocs,
        { ...a.draft, id: `sd-${n}`, reference: referenceOf(
          a.draft.issuedOn, n), sign: null, refusal: null,
        withdrawn: false }] };
    case "settle-doc-sign":
      return doc === undefined || !open(doc) ? s
        : edit(doc.id, (d) => ({ ...d, sign: a.sign, refusal: null }));
    case "settle-doc-refuse":
      return doc === undefined || !open(doc) ? s
        : edit(doc.id, (d) => ({ ...d, refusal: a.refusal }));
    case "settle-doc-withdraw":
      // A signed document is on record: it is taken back (undo) first.
      return doc === undefined || doc.sign !== null || doc.withdrawn ? s
        : edit(doc.id, (d) => ({ ...d, withdrawn: true }));
    case "settle-doc-undo":
      // Takes back the last step: a signature, else a refusal, else the
      // issue itself (the document is withdrawn).
      if (doc === undefined || doc.withdrawn) return s;
      return edit(doc.id, (d) => d.sign !== null ? { ...d, sign: null }
        : d.refusal !== null ? { ...d, refusal: null }
          : { ...d, withdrawn: true });
  }
}
