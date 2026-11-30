/**
 * Staffing minimums (LEA-015): one slice in the demo store. A saved
 * setting is a version, newest last, never edited in place. Nothing here
 * reads a clock: every action carries its own date and author.
 */

/** At least `min` people at work: in a department, or in one role of it
 * (`roleKey` is the role's English name as the people list has it). */
export interface MinimumRow {
  departmentId: string;
  roleKey: string | null;
  min: number;
}

export interface StaffingVersion {
  version: number;
  by: string;
  on: string;
  /** The check can be paused; versions keep the history. */
  enabled: boolean;
  minimums: MinimumRow[];
}

export interface StaffingSlice {
  /** Newest last; the last entry is the setting in force. */
  staffingVersions: StaffingVersion[];
}

export type StaffingAction =
  | { type: "stf-save"; by: string; on: string; enabled: boolean;
    minimums: MinimumRow[] };

export const STAFFING_INITIAL: StaffingSlice = { staffingVersions: [] };

export interface StaffingSetting {
  enabled: boolean;
  minimums: MinimumRow[];
}

/** Live with no minimum set: nothing is flagged until HR sets one. */
export const DEFAULT_STAFFING: StaffingSetting = { enabled: true,
  minimums: [] };

export const staffingSettingOf = (s: Pick<StaffingSlice,
  "staffingVersions">): StaffingSetting => {
  const v = s.staffingVersions.at(-1);
  return v === undefined ? DEFAULT_STAFFING
    : { enabled: v.enabled, minimums: v.minimums };
};

/** Whole numbers from 0 to 500; one row per department and role, the
 * last one named wins. */
export function cleanMinimums(rows: readonly MinimumRow[]): MinimumRow[] {
  const seen = new Map<string, MinimumRow>();
  for (const r of rows) {
    if (!Number.isInteger(r.min) || r.min < 0 || r.min > 500) continue;
    seen.set(`${r.departmentId}|${r.roleKey ?? ""}`, { departmentId:
      r.departmentId, roleKey: r.roleKey, min: r.min });
  }
  return [...seen.values()];
}

export function reduceStaffing<S extends StaffingSlice>(s: S,
  a: StaffingAction): S {
  switch (a.type) {
    case "stf-save":
      return { ...s, staffingVersions: [...s.staffingVersions, {
        version: s.staffingVersions.length + 1, by: a.by, on: a.on,
        enabled: a.enabled, minimums: cleanMinimums(a.minimums) }] };
  }
}
