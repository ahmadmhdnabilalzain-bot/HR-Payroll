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
  /** The page's language, for resolvers that carry Arabic (absent: en). */
  lang?: "en" | "ar";
}

/**
 * How the person fixes it, in place. Each kind reuses an action the
 * rest of the product already has. The kinds here are the core ones; a
 * module adds its own in `module.ts` (`interface FixMap { okr: {...} }`)
 * and its panel in `module.ui.tsx` (kernel/ui.ts), so this file and
 * `Fix.tsx` never list them.
 */
export interface FixMap {
  iban: { kind: "iban"; issue: Issue };
  tap: { kind: "tap"; issue: Issue; how: Resolution };
  decide: { kind: "decide"; approval: Approval };
  renew: { kind: "renew"; row: ExpiryView };
  gov: { kind: "gov"; letter: GovView };
  check: { kind: "check"; id: string; personId: string };
  task: { kind: "task"; task: TaskView };
  steps: { kind: "steps" };
}
export type Fix = FixMap[keyof FixMap];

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
  /** The role word of whoever acts now, where the table's row for
   * `ownerKey` is not that role (the Finance seat, the General
   * Manager): the Owner block shows it in place of the row's role. */
  ownerLabel?: string;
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
