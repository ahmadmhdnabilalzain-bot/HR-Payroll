/**
 * The focus tunnel's rules and its per-person memory. A personal
 * choice, kept per signed-in person in localStorage (every read and
 * write guarded; blocked storage means the tunnel is off), the same
 * way density is (prefs/density.ts). It applies only on the pay run
 * and on final settlements; on any other page it does nothing.
 */
export interface FocusRoute {
  section: string;
  rest: readonly string[];
}

/** The pages the tunnel may fold: the pay run and final settlements. */
export function isTunnelPage(r: FocusRoute): boolean {
  if (r.section === "pay-run") return true;
  return r.rest[0] === "settlements" || r.section === "settle-difc";
}

/** One key per signed-in person: role, and who when not the persona. */
export const focusKey = (role: string, meId: string | null): string =>
  `focus-tunnel:${role}:${meId ?? "-"}`;

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

const browserStore = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

export function readFocus(key: string, store: Store | null =
  browserStore()): boolean {
  try {
    return store?.getItem(key) === "on";
  } catch {
    return false;
  }
}

/** True when the choice was kept; false when storage refused it. */
export function writeFocus(key: string, on: boolean, store: Store | null =
  browserStore()): boolean {
  try {
    if (store === null) return false;
    store.setItem(key, on ? "on" : "off");
    return true;
  } catch {
    return false;
  }
}

/**
 * Whether Esc leaves focus now: it does not when a dialog, a menu or a
 * field has its own use of Esc, or the key was already handled.
 */
export function escLeaves(e: { key: string; defaultPrevented: boolean },
  doc: { querySelector(s: string): unknown },
  target: { tagName?: string; isContentEditable?: boolean } | null):
  boolean {
  if (e.key !== "Escape" || e.defaultPrevented) return false;
  if (doc.querySelector("dialog[open]") !== null) return false;
  if (doc.querySelector("[role='menu']") !== null) return false;
  const tag = target?.tagName?.toLowerCase() ?? "";
  if (tag === "input" || tag === "textarea" || tag === "select") {
    return false;
  }
  return target?.isContentEditable !== true;
}

/** Alt+Shift plus a letter, by physical key so it works in Arabic. */
export function isChord(e: { altKey: boolean; shiftKey: boolean;
  ctrlKey: boolean; metaKey: boolean; code: string }, code: string):
  boolean {
  return e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey &&
    e.code === code;
}
