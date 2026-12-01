import {
  wouldLockOut,
} from "../../../../../packages/api/src/security/ip-allowlist";

/**
 * The sign-in network list in the demo: the list in force (saved) and
 * the draft being edited. Pure: the reducer takes the slice and an
 * action and returns the next slice. Every change is audited by
 * ip-audit.ts.
 */

/** The bank's address in the demo: inside the head office range. */
export const SIGNIN_DEMO_INSIDE = "10.20.0.15";
/** A fictional address outside every range (RFC 5737 test net). */
export const SIGNIN_DEMO_OUTSIDE = "203.0.113.9";
/** Same ceiling as IpAllowListBody in the contract. */
export const SIGNIN_MAX_ENTRIES = 50;

export interface SignInRow {
  id: string;
  cidr: string;
  label: string;
}

export interface SignInConfig {
  enabled: boolean;
  entries: SignInRow[];
}

export interface SignInNetSlice {
  /** The list in force. Off by default. */
  signInSaved: SignInConfig;
  /** The list being edited. Save copies it to signInSaved. */
  signInDraft: SignInConfig;
  /** The next row number, so ids never repeat. */
  signInNext: number;
}

export type SignInNetAction =
  | { type: "signin-net-toggle"; enabled: boolean }
  | { type: "signin-net-add"; cidr: string; label: string }
  | { type: "signin-net-remove"; id: string; label: string }
  | { type: "signin-net-save" }
  | { type: "signin-net-discard" };

const SEED: SignInRow[] = [{ id: "signin-net-0", cidr: "10.20.0.0/24",
  label: "Head office" }];

export const SIGNIN_NET_INITIAL: SignInNetSlice = {
  signInSaved: { enabled: false, entries: SEED },
  signInDraft: { enabled: false, entries: SEED },
  signInNext: 1,
};

/** Whether the draft can be saved: a switched-on list needs a range,
 * and a save may not lock out the person saving it. */
export function canSaveSignIn(draft: SignInConfig): boolean {
  if (draft.enabled && draft.entries.length === 0) return false;
  return !wouldLockOut(draft, SIGNIN_DEMO_INSIDE);
}

export function reduceSignInNet<S extends SignInNetSlice>(s: S,
  a: SignInNetAction): S {
  switch (a.type) {
    case "signin-net-toggle":
      return { ...s, signInDraft: { ...s.signInDraft, enabled: a.enabled } };
    case "signin-net-add": {
      if (s.signInDraft.entries.length >= SIGNIN_MAX_ENTRIES) return s;
      const row: SignInRow = { id: `ip-${s.signInNext}`, cidr: a.cidr,
        label: a.label };
      return { ...s, signInNext: s.signInNext + 1,
        signInDraft: { ...s.signInDraft,
        entries: [...s.signInDraft.entries, row] } };
    }
    case "signin-net-remove":
      return { ...s, signInDraft: { ...s.signInDraft, entries:
        s.signInDraft.entries.filter((r) => r.id !== a.id) } };
    case "signin-net-save":
      return canSaveSignIn(s.signInDraft)
        ? { ...s, signInSaved: s.signInDraft } : s;
    case "signin-net-discard":
      return { ...s, signInDraft: s.signInSaved };
  }
}
