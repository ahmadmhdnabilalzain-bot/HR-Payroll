import type { Approval, DemoData, Issue } from "../demo/data/types";
import type { TimeData } from "../demo/data/time-types";
import type { Resolution, DemoState } from "../demo/state";
import type { ExpiryView, GovView } from "../people/expiry/model";
import type { TaskView } from "../ops/model";
import type { ItemKind } from "./href";

/** What a resolver reads: the demo's data and state, and the Time
 * chunk when it has loaded (tasks need it). */
export interface Ctx {
  d: DemoData;
  s: DemoState;
  time: TimeData | null;
}

/** How the person fixes it, in place. Each kind reuses an action the
 * rest of the product already has. */
export type Fix =
  | { kind: "iban"; issue: Issue }
  | { kind: "tap"; issue: Issue; how: Resolution }
  | { kind: "decide"; approval: Approval }
  | { kind: "renew"; row: ExpiryView }
  | { kind: "gov"; letter: GovView }
  | { kind: "check"; id: string; personId: string }
  | { kind: "task"; task: TaskView }
  | { kind: "shift"; item: "shift-gap" | "shift-warning" | "shift-claim" |
    "shift-swap"; id: string }
  | { kind: "fleet"; of: "vehicle" | "fine" | "reminder"; id: string }
  | { kind: "rec"; item: ItemKind; id: string }
  | { kind: "okr"; krId: string }
  | { kind: "intel"; ref: string }
  | { kind: "steps" };

export interface Fact {
  label: string;
  value: string;
  /** ISO date: dated facts are the record's own history. */
  iso?: string;
}

/** A person an item concerns, with the words for why. */
export interface ItemModel {
  type: ItemKind;
  id: string;
  /** Other ids the audit trail knows it by (a claim's approval). */
  keys?: string[];
  /** Short name of the kind: "Bank details", "Visa renewal". */
  label: string;
  title: string;
  what: string;
  why: string;
  /** When it began, ISO, and the words that go with it. */
  since: { iso: string; word: string } | null;
  state: "open" | "done";
  stateWord: string;
  /** The person it is about (their profile, their history). */
  personId: string | null;
  /** Who may open it besides HR and the General manager. */
  involves: string[];
  /** The responsibility table row, and who acts on it now. */
  ownerKey: string | null;
  ownerId: string | null;
  /** Steps in plain words: how to fix it. */
  how: string[];
  fix: Fix;
  /** The title of the fix block, where "How to fix it" does not fit. */
  fixTitle?: string;
  record: { href: string; label: string } | null;
  /** Pay items: the IT role never sees them. */
  pay: boolean;
  /** Dated facts from the record itself (the history's fallback). */
  facts: Fact[];
  /** Set when a notification opened it. */
  via?: string;
  /** The notification to mark read when this page opens. */
  noteId?: string;
}

export type Resolver = (c: Ctx, id: string) => ItemModel | null;
