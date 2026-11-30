import type { DeskCounters, DeskState } from "./model";

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;

/** Text a person typed: control and direction marks out, trimmed. */
export const clean = (t: string, max: number): string =>
  String(t).replace(CLEAN, " ").trim().slice(0, max);

/** Free text with line breaks kept (replies, notes, bodies). */
export const cleanBody = (t: string, max: number): string =>
  String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮⁦-⁩]/g,
    " ").replace(/\r\n?/g, "\n").trim().slice(0, max);

export const emailOk = (e: string): boolean =>
  e === "" || /^[^\s@]+@[^\s@]+$/.test(e);

const PREFIX: Record<keyof DeskCounters, string> = { ticket: "tk",
  msg: "msg", visit: "visit", canned: "can", article: "art", queue: "q",
  policy: "sla" };

export const pad = (n: number): string => String(n).padStart(4, "0");

/** The reference a ticket shows: HD-0021. */
export const refOf = (n: number): string => `HD-${pad(n)}`;

/** Take the next id of a kind. `d` is the reducer's own copy. */
export function mk(d: DeskState, c: keyof DeskCounters): string {
  const n = d.next[c];
  d.next[c] += 1;
  return `${PREFIX[c]}-${pad(n)}`;
}

export const put = <T extends { id: string }>(xs: readonly T[], row: T):
  T[] => xs.some((x) => x.id === row.id)
  ? xs.map((x) => x.id === row.id ? row : x) : [...xs, row];

export const isMinute = (n: unknown): n is number =>
  typeof n === "number" && Number.isSafeInteger(n) && n >= 0 &&
  n < 100000 * 1440;
