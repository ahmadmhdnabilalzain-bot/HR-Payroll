import { useEffect, useRef } from "react";
import { tenantIdOf } from "../tenant/tenant";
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
 * show it failing (recorded in LEDGER 24ar). The mobile sign-in code
 * (`signInCode`) is a one-time secret and is never kept. The single
 * sign-on test's state value is a secret too: see `withoutSecrets`.
 */
export const OMIT: readonly string[] = ["role", "signedIn", "meId",
  "seatGrants", "readOnly", "focusIssue", "sourcesOpen", "eidShown",
  "auditTampered", "auditCheck",
  // Who a support seat is, and the demo clock it is judged at, come
  // from the sign-in and the clock at load, never from the kept story
  // (security review, E). The seats themselves, with their revoked
  // flag and window, are kept and judged again at that clock.
  "supportId", "supportNow", "signInCode"];

/**
 * Nested one-time values that are never kept: the single sign-on test's
 * state value (sso.flow.nonce). A test in flight does not survive a
 * reload; the log of tests does.
 */
function withoutSecrets(kept: Record<string, unknown>)
  : Record<string, unknown> {
  const sso = kept["sso"];
  if (typeof sso !== "object" || sso === null || Array.isArray(sso)) {
    return kept;
  }
  return { ...kept, sso: { ...sso, flow: null } };
}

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

/** The company of this page: the address names it (`?tenant=`). */
function tenantOfPage(): string {
  try {
    return tenantIdOf(location.search);
  } catch {
    return "default";
  }
}

/** Every key this company's stories use (any build, any shape). The
 * colons cannot be in a company id, so "najma" never reads "najma-2". */
function ownPrefix(): string {
  return `${STORY_PREFIX}:${tenantOfPage()}:`;
}

/** The key: company, build, and the names of the state's keys (a code
 * change that adds or drops a slice field starts a fresh story, in dev
 * too). One company's story is never read as another company's. */
export function storyKey(initial: DemoState): string {
  const names = Object.keys(initial).filter((k) => !OMIT.includes(k))
    .sort().join(",");
  return `${ownPrefix()}v${BUILD}-${stamp(names)}`;
}

/** The kept copy of a state: every key but `OMIT`. */
export function encodeStory(s: DemoState): string {
  const kept: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) {
    if (!OMIT.includes(k)) kept[k] = v;
  }
  return JSON.stringify(withoutSecrets(kept), replacer);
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
  const have = withoutSecrets(kept as Record<string, unknown>);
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

/** Drops the kept copies: every company's (a reset), or this one's. */
function clearAll(own = false): void {
  const st = store();
  if (st === null) return;
  try {
    for (const k of Object.keys(st)) {
      const story = k.startsWith(STORY_PREFIX);
      // This company's copies, and copies from before they were kept
      // per company; a reset takes every company's and the markers.
      const mine = story && (k.startsWith(ownPrefix()) ||
        !k.startsWith(`${STORY_PREFIX}:`));
      if (own ? mine : story || k.startsWith(LOAD_PREFIX)) {
        st.removeItem(k);
      }
    }
  } catch {
    // Blocked storage: nothing was kept, nothing to clear.
  }
}

/**
 * The "last load ok" marker. A load that keeps a story writes this
 * page's stamp; once the app has drawn, the stamp goes (`markLoadOk`).
 * A stamp from another page, or "crash" (written when the app's root
 * boundary caught something), means the last load did not reach a
 * drawn page: that story is dropped, so a copy that crashed the app is
 * never replayed on reload.
 */
export const LOAD_PREFIX = "mubinflow-demo-load";
/** One marker per company, like the story it guards. */
export const loadMark = (): string => `${LOAD_PREFIX}:${tenantOfPage()}`;
const PAGE = String(typeof performance === "undefined" ? 0
  : performance.timeOrigin);

function setMark(st: Storage, v: string): void {
  try {
    st.setItem(loadMark(), v);
  } catch {
    // Not kept: the guard is off, nothing else is lost.
  }
}

/** The app drew a page: the story just loaded is good. */
export function markLoadOk(): void {
  const st = store();
  if (st === null) return;
  try {
    st.removeItem(loadMark());
  } catch {
    // Blocked storage.
  }
}

/** The root boundary caught a crash: the next load starts clean. */
export function markLoadCrashed(): void {
  const st = store();
  if (st !== null) setMark(st, "crash");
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
      // This company's older copies, and copies from before stories
      // were kept per company; another company's story stays.
      const old = k.startsWith(ownPrefix()) ? k !== key
        : !k.startsWith(`${STORY_PREFIX}:`);
      if (k.startsWith(STORY_PREFIX) && old) st.removeItem(k);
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
      const fresh = store();
      if (fresh !== null) setMark(fresh, PAGE);
      return initial;
    }
  } catch {
    return initial;
  }
  const st = store();
  if (st === null) return initial;
  try {
    const text = st.getItem(storyKey(initial));
    const mark = st.getItem(loadMark());
    if (mark !== null && mark !== PAGE) {
      // The last load never drew a page (or ended in a crash): that
      // copy is not replayed.
      clearAll(true);
      st.removeItem(loadMark());
      return initial;
    }
    setMark(st, PAGE);
    const kept = text === null ? null : decodeStory(text, initial);
    if (kept === null) {
      // A copy of another build or shape, or a damaged one: gone.
      clearAll(true);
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
