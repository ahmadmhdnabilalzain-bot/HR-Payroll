import type { AssistPerson } from "./assistant";

/** Small text helpers for the Meeting assistant. Pure. */
export interface NameEntry { id: string; name: string }

const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const WORD = /[\p{L}\p{N}\p{M}]/u;

export const stripControl = (s: string): string => s.replace(CONTROL, "");

/** One line, tidy: tabs as spaces, bullet or number removed, trimmed. */
export function tidy(raw: string): string {
  return raw.replace(/\t/g, " ")
    .replace(/^\s*(?:[-*•–]|\d{1,3}[.)])\s+/, "").trim();
}

export function capital(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Title clean-up: no dangling joiners or punctuation, capital first. */
export function cleanTitle(s: string): string {
  const t = s.replace(/\s+/g, " ")
    .replace(/^[\s,;:.\-–]+/, "")
    .replace(/(?:\s+(?:and|then|و))?[\s,;:.\-–]*$/i, "")
    .trim();
  return capital(t);
}

/** Every name of every person, longest first so "Sara Khan" beats
 * "Sara"; ties keep the order given, so the result is stable. */
export function nameEntries(people: AssistPerson[]): NameEntry[] {
  const all: NameEntry[] = [];
  for (const p of people) {
    for (const n of p.names) {
      if (n.trim()) all.push({ id: p.id, name: n.trim() });
    }
  }
  return all
    .map((e, i) => ({ e, i }))
    .sort((a, b) => b.e.name.length - a.e.name.length || a.i - b.i)
    .map((x) => x.e);
}

/** The person the line starts with (whole words only), and the rest. */
export function startsWithName(line: string, names: NameEntry[],
): { id: string; rest: string } | null {
  const lower = line.toLowerCase();
  for (const n of names) {
    const len = n.name.length;
    if (lower.slice(0, len) !== n.name.toLowerCase()) continue;
    const next = line.charAt(len);
    if (next && WORD.test(next)) continue;
    return { id: n.id, rest: line.slice(len) };
  }
  return null;
}
