/**
 * The desk's one state slice: an append-only log of what people did
 * (a step marked done, a plan booked, a paper job moved on). Every
 * derived fact on a desk page is a function of the seed, the app's own
 * records and this log, so an undo is taking the entry off. Nothing
 * here is an approval: `approvalItems` is never touched, so HR's
 * "Waiting for a decision" and the headline figures do not move.
 *
 * Entries are generic on purpose: an idea adds its own `kind` words
 * and `data` keys in its own folder, and this file is never edited to
 * add one.
 */
import type { Role } from "../demo/state";
import { adjustAllowed } from "./bonus/adjustGate";

export type DeskScalar = string | number | boolean;

export interface DeskEntry {
  seq: number;
  /** The idea's module id ("desk-landing"). */
  idea: string;
  /** What was done, in the idea's own words ("step-done"). */
  kind: string;
  /** The record it is about (a plan, a placement, a paper job). */
  ref: string;
  /** Who did it. */
  by: string;
  /** ISO: the demo's today. */
  on: string;
  /** A short note the person typed; may be empty. */
  note: string;
  data: Readonly<Record<string, DeskScalar>>;
}

export type DeskDraft = Omit<DeskEntry, "seq">;

export interface DeskSlice {
  desk: { log: DeskEntry[]; next: number };
}

export type DeskAction =
  | { type: "desk-log"; entry: DeskDraft; role: Role }
  | { type: "desk-unlog"; seq: number };

export const DESK_INITIAL: DeskSlice = { desk: { log: [], next: 1 } };

/** Both reducers write fresh copies; the seq is made here, so a
 * reducer that runs twice (StrictMode) cannot fork the counter. */
export function reduceDesk<S extends DeskSlice>(s: S, a: DeskAction): S {
  switch (a.type) {
    case "desk-log": {
      if (!adjustAllowed(s, a.role, a.entry)) return s;
      return { ...s, desk: { next: s.desk.next + 1,
        log: [...s.desk.log, { ...a.entry, seq: s.desk.next }] } };
    }
    case "desk-unlog": return { ...s, desk: { ...s.desk,
      log: s.desk.log.filter((e) => e.seq !== a.seq) } };
  }
}

export const isDeskAction = (t: string): boolean => t.startsWith("desk-");

/** An idea's entries, oldest first, optionally of one kind. */
export const entriesOf = (s: DeskSlice, idea: string, kind?: string)
  : DeskEntry[] => s.desk.log.filter((e) => e.idea === idea &&
  (kind === undefined || e.kind === kind));

/** The latest entry of a kind for a record, or null. */
export const lastEntry = (s: DeskSlice, idea: string, kind: string,
  ref: string): DeskEntry | null =>
  entriesOf(s, idea, kind).filter((e) => e.ref === ref).at(-1) ?? null;
