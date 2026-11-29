/**
 * The labour module's one state slice: an append-only log of what
 * people did (a worker moved to another crew, a trade set, renewals
 * booked as tasks). Every figure on a labour page is a function of the
 * seed, the app's own records and this log, so an undo is taking the
 * entry off. Nothing here is an approval: `approvalItems` is never
 * touched, so HR's "Waiting for a decision" and the headline figures
 * do not move.
 */
export type LabourKind = "crew-move" | "trade-set" | "renewal-book";

export interface LabourEntry {
  seq: number;
  kind: LabourKind;
  /** The record it is about: a staff id, or a paper's id. */
  ref: string;
  /** Who did it. */
  by: string;
  /** ISO: the demo's today. */
  on: string;
  data: Readonly<Record<string, string | number>>;
}

export type LabourDraft = Omit<LabourEntry, "seq">;

export interface LabourSlice {
  labour: { log: LabourEntry[]; next: number };
}

export type LabourAction =
  | { type: "labour-log"; entry: LabourDraft }
  | { type: "labour-unlog"; seq: number };

export const LABOUR_INITIAL: LabourSlice = { labour: { log: [], next: 1 } };

/** The seq is made here, so a reducer that runs twice cannot fork it. */
export function reduceLabour<S extends LabourSlice>(s: S, a: LabourAction)
  : S {
  switch (a.type) {
    case "labour-log": return { ...s, labour: { next: s.labour.next + 1,
      log: [...s.labour.log, { ...a.entry, seq: s.labour.next }] } };
    case "labour-unlog": return { ...s, labour: { ...s.labour,
      log: s.labour.log.filter((e) => e.seq !== a.seq) } };
  }
}

export const entriesOf = (s: LabourSlice, kind: LabourKind)
  : LabourEntry[] => s.labour.log.filter((e) => e.kind === kind);

/** The latest entry of a kind for a record, or null. */
export const lastEntry = (s: LabourSlice, kind: LabourKind, ref: string)
  : LabourEntry | null =>
  entriesOf(s, kind).filter((e) => e.ref === ref).at(-1) ?? null;
