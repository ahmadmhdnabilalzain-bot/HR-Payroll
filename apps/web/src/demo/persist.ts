import { useEffect, useRef } from "react";
import type { DemoState } from "./state";

/**
 * Keeping the demo's story across a reload (write-and-reflect audit,
 * section 7): a client enters something, reloads, and still sees it.
 *
 * - Where: `sessionStorage`. It survives a reload and a same-tab
 *   navigation, dies with the tab and never reaches another visitor or
 *   another presenter on a shared laptop (not `localStorage`).
 * - What: every slice of the state, or none. Left out: who is signed
 *   in and how (`localStorage` keeps that), view state, and the "edit
 *   one entry" switch of the audit trail (see `OMIT`).
 * - When: written 300 ms after the last change, and at once when the
 *   page is hidden or closed. Read once, before the first render.
 * - Safety: the key carries the build and the shape of the state, and
 *   a copy that is corrupt, old, from another build or of another
 *   shape is dropped for the start state. Blocked or full storage is
 *   never an error: the story is simply not kept.
 * - Reset: `?reset=1` on the address, or `resetStory()` (the role
 *   menu). Both clear the copy; the menu also reloads.
 */

/** The build, when the bundler defines it (vite.config.ts); "dev". */
declare const __BUILD_ID__: string | undefined;
const BUILD = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "dev";

export const STORY_PREFIX = "mubinflow-demo-story";
const DEBOUNCE_MS = 300;

/**
 * Not kept. Who is signed in comes from `localStorage` at load
 * (sign-in.ts); the rest is view state, or a live switch. The audit
 * trail's "edit one entry" switch and its last check are left out on
 * purpose: the entries themselves are kept, so after a reload the
 * chain checks clean, and a presenter turns the switch on again to
 * show it failing (recorded in LEDGER 24ar).
 */
export const OMIT: readonly string[] = ["role", "signedIn", "meId",
  "seatGrants", "readOnly", "focusIssue", "sourcesOpen", "eidShown",
  "auditTampered", "auditCheck"];

/* ---------------------------- encoding ------------------------------- */

interface Tag { $t: "big" | "set" | "map" | "date"; v: unknown }

/** JSON with the four values it cannot hold: money is a bigint. */
function replacer(this: Record<string, unknown>, key: string,
  value: unknown): unknown {
  const raw = this[key];
  if (typeof raw === "bigint") return { $t: "big", v: raw.toString() };
  if (raw instanceof Set) return { $t: "set", v: [...raw] };
  if (raw instanceof Map) return { $t: "map", v: [...raw] };
  if (raw instanceof Date) return { $t: "date", v: raw.toISOString() };
  return value;
}

function reviver(_key: string, value: unknown): unknown {
  if (typeof value !== "object" || value === null) return value;
  const t = value as Partial<Tag>;
  switch (t.$t) {
    case "big": return BigInt(t.v as string);
    case "set": return new Set(t.v as unknown[]);
    case "map": return new Map(t.v as [unknown, unknown][]);
    case "date": return new Date(t.v as string);
    default: return value;
  }
}

/** FNV-1a: a short stamp of the state's shape. */
function stamp(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/** The key: build, and the names of the state's keys (a code change
 * that adds or drops a slice field starts a fresh story, in dev too). */
export function storyKey(initial: DemoState): string {
  const names = Object.keys(initial).filter((k) => !OMIT.includes(k))
    .sort().join(",");
  return `${STORY_PREFIX}-v${BUILD}-${stamp(names)}`;
}

/** The kept copy of a state: every key but `OMIT`. */
export function encodeStory(s: DemoState): string {
  const kept: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) {
    if (!OMIT.includes(k)) kept[k] = v;
  }
  return JSON.stringify(kept, replacer);
}

/** Same kind of value as the start state's (null starts accept any). */
function sameKind(start: unknown, kept: unknown): boolean {
  if (start === null || start === undefined) return true;
  if (Array.isArray(start)) return Array.isArray(kept);
  if (start instanceof Set || start instanceof Map) {
    return kept instanceof (start instanceof Set ? Set : Map);
  }
  if (typeof start === "object") {
    return typeof kept === "object" && kept !== null &&
      !Array.isArray(kept);
  }
  return typeof kept === typeof start;
}

/**
 * The state a copy holds laid over `initial`, or null when the copy is
 * not whole: not JSON, not an object, a key the state does not have, a
 * key it lacks, or a value of another kind. All slices or none: ids
 * come from counters that live with their lists.
 */
export function decodeStory(text: string, initial: DemoState):
  DemoState | null {
  let kept: unknown;
  try {
    kept = JSON.parse(text, reviver);
  } catch {
    return null;
  }
  if (typeof kept !== "object" || kept === null || Array.isArray(kept)) {
    return null;
  }
  const have = kept as Record<string, unknown>;
  const start = initial as unknown as Record<string, unknown>;
  const want = Object.keys(start).filter((k) => !OMIT.includes(k));
  if (Object.keys(have).some((k) => !want.includes(k))) return null;
  for (const k of want) {
    if (!(k in have)) {
      if (start[k] !== null && start[k] !== undefined) return null;
    } else if (!sameKind(start[k], have[k])) return null;
  }
  return { ...initial, ...have } as DemoState;
}

/* ----------------------------- storage ------------------------------- */

/** The tab's storage, or null: reaching for it can throw too. */
function store(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function clearAll(): void {
  const st = store();
  if (st === null) return;
  try {
    for (const k of Object.keys(st)) {
      if (k.startsWith(STORY_PREFIX)) st.removeItem(k);
    }
  } catch {
    // Blocked storage: nothing was kept, nothing to clear.
  }
}

/** Set by a reset: nothing is written again before the page goes. */
let off = false;
let timer: ReturnType<typeof setTimeout> | null = null;
let last = "";

function cancel(): void {
  if (timer !== null) clearTimeout(timer);
  timer = null;
}

/** Writes the copy now (also drops any copy of an older build). */
export function saveStory(s: DemoState, initial: DemoState): void {
  cancel();
  if (off) return;
  const st = store();
  if (st === null) return;
  try {
    const text = encodeStory(s);
    if (text === last) return;
    const key = storyKey(initial);
    for (const k of Object.keys(st)) {
      if (k.startsWith(STORY_PREFIX) && k !== key) st.removeItem(k);
    }
    st.setItem(key, text);
    last = text;
  } catch {
    // Blocked, full, or not serialisable: the story is not kept.
  }
}

function stripResetParam(): void {
  try {
    const q = new URLSearchParams(location.search);
    q.delete("reset");
    const rest = q.toString();
    history.replaceState(history.state, "", location.pathname +
      (rest === "" ? "" : `?${rest}`) + location.hash);
  } catch {
    // No history to rewrite: the reset still happened.
  }
}

/**
 * The start state, or the one kept for this tab. `?reset=1` clears the
 * kept copy first (and takes the word off the address).
 */
export function loadStory(initial: DemoState): DemoState {
  try {
    if (new URLSearchParams(location.search).get("reset") === "1") {
      clearAll();
      stripResetParam();
      return initial;
    }
  } catch {
    return initial;
  }
  const st = store();
  if (st === null) return initial;
  try {
    const text = st.getItem(storyKey(initial));
    const kept = text === null ? null : decodeStory(text, initial);
    if (kept === null) {
      // A copy of another build or shape, or a damaged one: gone.
      clearAll();
      return initial;
    }
    last = text ?? "";
    return kept;
  } catch {
    return initial;
  }
}

/** The role menu's "Reset the demo story": clear, stop writing, reload. */
export function resetStory(reload: () => void = () =>
  location.reload()): void {
  off = true;
  cancel();
  clearAll();
  reload();
}

/** For tests: back to a fresh page's module state. */
export function restartPersistence(): void {
  off = false;
  last = "";
  cancel();
}

/** Keeps the story in step with the state (see the file's header). */
export function usePersistStory(state: DemoState): void {
  const latest = useRef(state);
  const start = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (state === start.current) return undefined;
    cancel();
    timer = setTimeout(() => saveStory(latest.current, start.current),
      DEBOUNCE_MS);
    return cancel;
  }, [state]);
  useEffect(() => {
    const flush = (): void => {
      if (latest.current !== start.current) {
        saveStory(latest.current, start.current);
      }
    };
    const hidden = (): void => {
      if (document.visibilityState === "hidden") flush();
    };
    addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
}
