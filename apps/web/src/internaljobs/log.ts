import type { DemoState } from "../demo/state";
import type { InternalEntry, InternalSetting } from "./state";
import { WINDOW_DEFAULT } from "./window";

/**
 * The internal job board's log folded into what the screens show: the
 * settings now, the interests, and the setting rows of the change log.
 * Entries still in force are those that are not an undo and not taken
 * back. Pure.
 */

type S = Pick<DemoState, "internalLog">;

export const DEFAULTS: Readonly<Record<InternalSetting, number>> = {
  windowDays: WINDOW_DEFAULT, tellManager: 1,
};

export function liveEntries(s: S): InternalEntry[] {
  const undone = new Set(s.internalLog.flatMap((e) => e.op.kind === "undo"
    ? [e.op.of] : []));
  return s.internalLog.filter((e) => e.op.kind !== "undo" &&
    !undone.has(e.seq));
}

/** A setting now: its latest live value, else the default. */
export function settingNow(s: S, key: InternalSetting): number {
  const last = liveEntries(s).filter((e) => e.op.kind === "setting" &&
    e.op.key === key).at(-1);
  if (last !== undefined && last.op.kind === "setting") return last.op.value;
  return DEFAULTS[key];
}

export interface InterestRow {
  seq: number;
  reqKey: string;
  employeeId: string;
  name: string;
  email: string;
  note: string;
  candId: string;
  /** True when the setting told the hiring manager. */
  notice: boolean;
  on: string;
  by: string;
}

/** Every interest in force (an interest is never taken back). */
export function interestsOf(s: S): InterestRow[] {
  return liveEntries(s).flatMap((e): InterestRow[] => e.op.kind !==
    "interest" ? [] : [{ seq: e.seq, reqKey: e.op.reqKey,
      employeeId: e.op.employeeId, name: e.op.name, email: e.op.email,
      note: e.op.note, candId: e.op.candId, notice: e.op.notice,
      on: e.on, by: e.by }]);
}

export interface SettingRow {
  seq: number;
  key: InternalSetting;
  value: number;
  before: number;
  by: string;
  on: string;
  /** Still in force (not taken back). */
  live: boolean;
  /** The latest live change of its setting: the one Undo takes back. */
  latest: boolean;
}

/** Every setting change, taken back or not, for the change log. */
export function settingRows(s: S): SettingRow[] {
  const live = liveEntries(s);
  return s.internalLog.flatMap((e): SettingRow[] => {
    if (e.op.kind !== "setting") return [];
    const op = e.op;
    const latest = live.filter((x) => x.op.kind === "setting" &&
      x.op.key === op.key).at(-1);
    return [{ seq: e.seq, key: op.key, value: op.value, before: op.before,
      by: e.by, on: e.on, live: live.some((x) => x.seq === e.seq),
      latest: latest?.seq === e.seq }];
  });
}
