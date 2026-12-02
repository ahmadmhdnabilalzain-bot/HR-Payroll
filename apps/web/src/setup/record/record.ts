import {
  appendVersion,
  type Json,
  type Outcome,
  type VersionHistory,
} from "@payroll/tenant";
import type { RuleEdit } from "../rules/state";

/**
 * The one place a Setup save is recorded as a configuration version.
 * Every Setup save action that changes a setting writes its audit line
 * in demo/audit-actions.ts (or its module's audit) and is listed in
 * SETUP_SAVE_TYPES; tests/unit/setup-record.test.ts checks each entry.
 *
 * Versions are never stored: `versionsOf` reads them from the recorded
 * rule edits, in the order they happened, so the list cannot drift from
 * what the store holds.
 */
export const SETUP_SAVE_TYPES = [
  "rule-edit", "rule-undo",
  "connect-edit", "connect-undo",
  "signing-edit", "signing-undo",
  "access-signoff", "access-unsign",
  "removal",
] as const;
export type SetupSaveType = (typeof SETUP_SAVE_TYPES)[number];

export interface SettingChange {
  /** The setting's key, e.g. "policy:annualDays". */
  key: string;
  /** The change in plain words, e.g. "Annual leave set to 31 days". */
  what: string;
  /** The value now in force; "default" when the law's own applies. */
  value: Json | null;
  /** Who made the change, as the audit trail names them. */
  who: string;
  /** The demo's day (ISO). The app's clock, never read here. */
  on: string;
}

/** A copy of the config with one Setup setting set. Pure. */
function withSetting(config: Json, key: string, value: Json): Json {
  const c = JSON.parse(JSON.stringify(config)) as { [k: string]: Json };
  const setup = (c["setup"] ?? {}) as { [k: string]: Json };
  setup[key] = value;
  c["setup"] = setup;
  return c;
}

/**
 * Add a configuration version for one Setup change. A secret (value
 * null) is recorded as "changed" only. Refuses a change that changes
 * nothing.
 */
export function recordSetting(history: VersionHistory,
  c: SettingChange): Outcome<VersionHistory> {
  const head = history[history.length - 1];
  const stored: Json = c.value ?? "changed";
  return appendVersion(history, {
    config: withSetting(head?.config ?? {}, c.key, stored),
    who: c.who, when: c.on, reason: c.what,
  });
}

interface Step { seq: number; edit: RuleEdit; undo: boolean }

/** Each edit, and each undo, in the order they happened. */
function stepsOf(edits: readonly RuleEdit[]): Step[] {
  return edits.flatMap((edit): Step[] => {
    const made: Step = { seq: edit.id, edit, undo: false };
    return edit.undone ? [made, { seq: edit.undoneSeq ?? edit.id,
      edit, undo: true }] : [made];
  }).sort((a, b) => a.seq - b.seq);
}

/** The edit in force for `key` after step `seq`, or null. */
function inForce(edits: readonly RuleEdit[], key: string, seq: number)
  : RuleEdit | null {
  const live = edits.filter((x) => x.key === key && x.id <= seq &&
    !(x.undone && (x.undoneSeq === undefined || x.undoneSeq <= seq)));
  return live.sort((a, b) => b.id - a.id)[0] ?? null;
}

/**
 * The versions the recorded edits make, on top of the seeded history.
 * An edit adds a version with its value; an undo adds one with the value
 * then in force (the law's own, "default", when none). A step that
 * changes nothing adds no version. Pure.
 */
export function versionsOf(seed: VersionHistory,
  edits: readonly RuleEdit[]): VersionHistory {
  let h = seed;
  for (const step of stepsOf(edits)) {
    const e = step.edit;
    const now = inForce(edits, e.key, step.seq);
    const out = recordSetting(h, {
      key: e.key,
      what: step.undo ? `Undone: ${e.what}` : e.what,
      value: now === null ? "default" : now.value,
      who: step.undo ? e.undoneBy ?? e.who : e.who,
      on: step.undo ? e.undoneOn ?? e.on : e.on,
    });
    if (out.ok) h = out.value;
  }
  return h;
}
