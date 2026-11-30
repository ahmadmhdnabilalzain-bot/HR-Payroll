import type { Contract, Kind, Status } from "./model";
import { statusOf, type Counts } from "./world";

/**
 * The lists the overview tiles open. A tile and the list it opens are
 * built from the same `Counts`, so a tile never says one number and its
 * list shows another. Pure: the register page and the tests share it.
 */
export const PRESETS = ["all", "expiring-30", "expiring-60", "expiring-90",
  "expired", "awaiting"] as const;
export type Preset = (typeof PRESETS)[number];

export const isPreset = (t: string | undefined): t is Preset =>
  (PRESETS as readonly string[]).includes(t ?? "");

export function presetList(list: readonly Contract[], k: Counts,
  p: Preset): Contract[] {
  switch (p) {
    case "expiring-30": return k.d30;
    case "expiring-60": return k.d60;
    case "expiring-90": return k.d90;
    case "expired": return k.expired;
    case "awaiting": return k.awaiting;
    default: return [...list];
  }
}

export interface Choice { kind: Kind | ""; status: Status | ""; owner: string;
  q: string }

export const NO_CHOICE: Choice = { kind: "", status: "", owner: "", q: "" };

/** The kind, status, owner and search a person chose, on top of a list. */
export function choose(rows: readonly Contract[], p: Choice, today: string,
  lead: number): Contract[] {
  const q = p.q.trim().toLowerCase();
  return rows.filter((c) => (p.kind === "" || c.kind === p.kind) &&
    (p.status === "" || statusOf(c, today, lead) === p.status) &&
    (p.owner === "" || c.ownerId === p.owner) &&
    (q === "" || `${c.ref} ${c.titleEn} ${c.titleAr} ${c.counterparty}`
      .toLowerCase().includes(q)));
}
