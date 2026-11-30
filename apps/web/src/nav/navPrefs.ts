import { useCallback, useEffect, useState } from "react";
import { useOptionalDemo } from "../demo/state";

/**
 * What the shell remembers per signed-in person (LEDGER 24cq): whether
 * the rail is folded, pinned areas, saved views and recent pages. One
 * guarded localStorage key per person, like density (prefs/density.ts):
 * blocked storage or junk gives the defaults and nothing breaks.
 */
export interface SavedView {
  id: string;
  label: string;
  href: string;
}

export interface RecentPage {
  href: string;
  label: string;
  at: number;
}

export interface NavPrefs {
  folded: boolean;
  /** Area ids, in the order pinned. */
  pins: string[];
  saved: SavedView[];
  recent: RecentPage[];
}

export const EMPTY_NAV: NavPrefs = { folded: false, pins: [], saved: [],
  recent: [] };

export const RECENT_MAX = 8;
export const SAVED_MAX = 12;
export const PINS_MAX = 12;

export const navKey = (role: string, meId: string | null): string =>
  `nav:${role}:${meId ?? "-"}`;

const store = (): Storage | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

const strings = (v: unknown): string[] => Array.isArray(v)
  ? v.filter((x): x is string => typeof x === "string") : [];

export function parseNav(raw: string | null): NavPrefs {
  if (raw === null) return EMPTY_NAV;
  try {
    const v = JSON.parse(raw) as Record<string, unknown>;
    const list = <T,>(x: unknown, ok: (r: Record<string, unknown>) => T |
      null): T[] => (Array.isArray(x) ? x : []).flatMap((r) => {
      const hit = typeof r === "object" && r !== null
        ? ok(r as Record<string, unknown>) : null;
      return hit === null ? [] : [hit];
    });
    return {
      folded: v["folded"] === true,
      pins: strings(v["pins"]).slice(0, PINS_MAX),
      saved: list(v["saved"], (r) => typeof r["id"] === "string" &&
        typeof r["label"] === "string" && typeof r["href"] === "string"
        ? { id: r["id"], label: r["label"], href: r["href"] } : null)
        .slice(0, SAVED_MAX),
      recent: list(v["recent"], (r) => typeof r["href"] === "string" &&
        typeof r["label"] === "string" && typeof r["at"] === "number"
        ? { href: r["href"], label: r["label"], at: r["at"] } : null)
        .slice(0, RECENT_MAX),
    };
  } catch {
    return EMPTY_NAV;
  }
}

export function readNav(key: string): NavPrefs {
  try {
    return parseNav(store()?.getItem(key) ?? null);
  } catch {
    return EMPTY_NAV;
  }
}

export function writeNav(key: string, p: NavPrefs): boolean {
  try {
    const s = store();
    if (s === null) return false;
    s.setItem(key, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

/** Pure edits, so they are tested without a browser. */
export const togglePin = (p: NavPrefs, id: string): NavPrefs => ({ ...p,
  pins: p.pins.includes(id) ? p.pins.filter((x) => x !== id)
    : [...p.pins, id].slice(-PINS_MAX) });

export const addRecent = (p: NavPrefs, r: RecentPage): NavPrefs => ({ ...p,
  recent: [r, ...p.recent.filter((x) => x.href !== r.href)]
    .slice(0, RECENT_MAX) });

export const saveView = (p: NavPrefs, v: SavedView): NavPrefs => ({ ...p,
  saved: [v, ...p.saved.filter((x) => x.id !== v.id)].slice(0, SAVED_MAX) });

export const dropView = (p: NavPrefs, id: string): NavPrefs => ({ ...p,
  saved: p.saved.filter((x) => x.id !== id) });

/** Same-page signal so the rail, the index and the palette agree. */
const CHANGED = "mubinflow:nav";

export interface NavApi extends NavPrefs {
  setFolded(v: boolean): void;
  pin(id: string): void;
  remember(r: RecentPage): void;
  save(v: SavedView): void;
  unsave(id: string): void;
}

export function useNavPrefs(): NavApi {
  const demo = useOptionalDemo()?.state;
  const key = navKey(demo?.role ?? "hr", demo?.meId ?? null);
  const [p, setP] = useState<NavPrefs>(() => readNav(key));
  useEffect(() => setP(readNav(key)), [key]);
  useEffect(() => {
    const on = (): void => setP(readNav(key));
    addEventListener(CHANGED, on);
    return () => removeEventListener(CHANGED, on);
  }, [key]);
  const edit = useCallback((f: (x: NavPrefs) => NavPrefs): void => {
    const next = f(readNav(key));
    writeNav(key, next);
    setP(next);
    dispatchEvent(new Event(CHANGED));
  }, [key]);
  return {
    ...p,
    setFolded: (v) => edit((x) => ({ ...x, folded: v })),
    pin: (id) => edit((x) => togglePin(x, id)),
    remember: (r) => edit((x) => addRecent(x, r)),
    save: (v) => edit((x) => saveView(x, v)),
    unsave: (id) => edit((x) => dropView(x, id)),
  };
}
