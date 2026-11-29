/**
 * When the person signed in, for the long-session notice. Nothing else
 * keeps it (the sign-in is a role word in storage), so it has its own
 * key: set when a sign-in is first seen, cleared at sign-out. A tab
 * that opens already signed in with no mark (the e2e seed does) starts
 * the clock now. Storage can be blocked: the mark then lives for the
 * page only.
 */
export const SINCE_KEY = "signedInSince";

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

/** Keeps the mark that is there, else sets it to `now`. */
export function ensureSince(now: number): number {
  const had = readSince();
  if (had !== null) return had;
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
