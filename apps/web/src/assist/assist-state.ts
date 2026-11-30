/**
 * The Assistant's one append-only log: a question asked (which rule
 * answered, never the words) and a receipt text read (how many fields
 * were found, never the text). Nothing here is an approval: HR's
 * "Waiting for a decision" never moves. A saved receipt is a draft in
 * the document reader's own slice (docread-state.ts), which audits it.
 */
export interface AssistEntry {
  seq: number;
  kind: "ask" | "scan";
  /** The rule id for an ask ("none" or "denied:<id>" when no answer);
   * "found/total" for a scan. */
  ref: string;
  by: string;
  /** ISO: the demo's today. */
  on: string;
}

export interface AssistSlice {
  assistLog: AssistEntry[];
  /** Counter for seq: made in the reducer (StrictMode safe). */
  nextAssist: number;
}

export type AssistAction =
  | { type: "assist-log"; entry: Omit<AssistEntry, "seq"> };

export const ASSIST_INITIAL: AssistSlice = { assistLog: [],
  nextAssist: 1 };

export function reduceAssist<S extends AssistSlice>(s: S, a: AssistAction)
  : S {
  return { ...s, assistLog: [...s.assistLog, { ...a.entry,
    seq: s.nextAssist }], nextAssist: s.nextAssist + 1 };
}
