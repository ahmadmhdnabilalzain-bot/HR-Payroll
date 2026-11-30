/**
 * When the person signed in, for the long-session notice. Nothing else
 * keeps it (the sign-in is a role word in storage), so it has its own
 * key: set when a sign-in is first seen, cleared at sign-out. A tab
 * that opens already signed in with no mark (the e2e seed does) starts
 * the clock now. Storage can be blocked: the mark then lives for the
 * page only.
 */
export const SINCE_KEY = "signedInSince";

/**
 * A mark older than this is from an earlier day, not this stretch (a
 * tab closed without signing out): it is dropped when read at load, so
 * the long-session notice does not greet a fresh visit with an old time.
 */
export const STALE_MS = 24 * 60 * 60 * 1000;

let memory: number | null = null;

export function readSince(): number | null {
  try {
    const v = Number(localStorage.getItem(SINCE_KEY));
    if (Number.isFinite(v) && v > 0) return v;
  } catch {
    // Blocked storage: use the page's own mark.
  }
  return memory;
}

/**
 * Keeps the mark that is there, else sets it to `now`. A mark older
 * than `staleMs` (a day, unless told otherwise) is cleared first.
 */
export function ensureSince(now: number, staleMs: number = STALE_MS):
  number {
  const had = readSince();
  if (had !== null && now - had <= staleMs) return had;
  if (had !== null) clearSince();
  memory = now;
  try {
    localStorage.setItem(SINCE_KEY, String(now));
  } catch {
    // Blocked storage.
  }
  return now;
}

export function clearSince(): void {
  memory = null;
  try {
    localStorage.removeItem(SINCE_KEY);
  } catch {
    // Blocked storage.
  }
}

/** "08:42", 24-hour, in the company's time zone. */
export function clockTime(at: number, lang: "en" | "ar"): string {
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-AE-u-nu-latn"
    : "en-AE-u-nu-latn", { timeZone: "Asia/Dubai", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23" }).format(new Date(at));
}
