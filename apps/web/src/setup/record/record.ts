import {
  appendVersion,
  type Json,
  type Outcome,
  type VersionHistory,
} from "@payroll/tenant";

/**
 * The one place a Setup save records a company setting. Each Setup
 * action that saves a setting is listed here: the audit line for it is
 * written by demo/audit-actions.ts, and the configuration version by
 * recordSetting below. The test tests/unit/setup-record.test.ts fails
 * when a listed action has no audit line.
 */
export const SETUP_SAVE_TYPES = ["rule-edit", "rule-undo"] as const;
export type SetupSaveType = (typeof SETUP_SAVE_TYPES)[number];

export interface SettingChange {
  /** The setting's key, e.g. "policy:annualDays". */
  key: string;
  /** The change in plain words, e.g. "Annual leave set to 31 days". */
  what: string;
  /** The new value; null for a secret, which is never copied. */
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
 * Add a configuration version for one Setup change. A secret is
 * recorded as "changed" only. Refuses a change that changes nothing.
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
