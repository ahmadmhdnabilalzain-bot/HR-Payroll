import { wouldLockOut } from "../../../../../packages/api/src/security/ip-allowlist";

/**
 * The sign-in network list in the demo: the list in force (saved) and
 * the draft being edited. Pure: the reducer takes the slice and an
 * action and returns the next slice. Every change is audited by
 * ip-audit.ts.
 */

/** The bank's address in the demo: inside the head office range. */
export const DEMO_INSIDE = "10.20.0.15";
/** A fictional address outside every range (RFC 5737 test net). */
export const DEMO_OUTSIDE = "203.0.113.9";
/** Same ceiling as IpAllowListBody in the contract. */
export const IP_MAX_ENTRIES = 50;

export interface IpRow {
  id: string;
  cidr: string;
  label: string;
}

export interface IpConfig {
  enabled: boolean;
  entries: IpRow[];
}

export interface IpSlice {
  /** The list in force. Off by default. */
  ipSaved: IpConfig;
  /** The list being edited. Save copies it to ipSaved. */
  ipDraft: IpConfig;
  /** The next row number, so ids never repeat. */
  ipNext: number;
}

export type IpAction =
  | { type: "ip-toggle"; enabled: boolean }
  | { type: "ip-add"; cidr: string; label: string }
  | { type: "ip-remove"; id: string; label: string }
  | { type: "ip-save" }
  | { type: "ip-discard" };

const SEED: IpRow[] = [{ id: "ip-0", cidr: "10.20.0.0/24",
  label: "Head office" }];

export const IP_INITIAL: IpSlice = {
  ipSaved: { enabled: false, entries: SEED },
  ipDraft: { enabled: false, entries: SEED },
  ipNext: 1,
};

/** Whether the draft can be saved: a switched-on list needs a range,
 * and a save may not lock out the person saving it. */
export function canSave(draft: IpConfig): boolean {
  if (draft.enabled && draft.entries.length === 0) return false;
  return !wouldLockOut(draft, DEMO_INSIDE);
}

export function reduceIp<S extends IpSlice>(s: S, a: IpAction): S {
  switch (a.type) {
    case "ip-toggle":
      return { ...s, ipDraft: { ...s.ipDraft, enabled: a.enabled } };
    case "ip-add": {
      if (s.ipDraft.entries.length >= IP_MAX_ENTRIES) return s;
      const row: IpRow = { id: `ip-${s.ipNext}`, cidr: a.cidr,
        label: a.label };
      return { ...s, ipNext: s.ipNext + 1, ipDraft: { ...s.ipDraft,
        entries: [...s.ipDraft.entries, row] } };
    }
    case "ip-remove":
      return { ...s, ipDraft: { ...s.ipDraft, entries:
        s.ipDraft.entries.filter((r) => r.id !== a.id) } };
    case "ip-save":
      return canSave(s.ipDraft) ? { ...s, ipSaved: s.ipDraft } : s;
    case "ip-discard":
      return { ...s, ipDraft: s.ipSaved };
  }
}
