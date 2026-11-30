import { add, fils, type Fils } from "../money";
import type { BankResultLine, SentLine } from "./types";

/**
 * Matching a channel's result lines to the file that was sent, line by
 * line, on reference, account and amount in fils (all three must be
 * equal). Pure: no clock, no network, no guess. Each sent line ends in
 * one state:
 * - `matched`: a result line with the same key says it was paid;
 * - `rejected`: a result line with the same key says it came back, with
 *   the channel's code;
 * - `missing`: no result line has its key (the payment's fate is not
 *   known; it is never assumed paid);
 * and each result line that no sent line took is `unexpected`.
 *
 * A note says why a line did not match when the reason is plain: the
 * same reference came back with another amount (`amount-differs`) or
 * another account (`account-differs`), or the same key came back twice
 * (`duplicate`: the first is taken, the second is unexpected).
 */
export type MatchState = "matched" | "rejected" | "missing" | "unexpected";

export const MATCH_STATES: readonly MatchState[] = ["matched", "rejected",
  "missing", "unexpected"];

export type MatchNote = "" | "duplicate" | "amount-differs" |
  "account-differs";

export interface LineMatch {
  state: MatchState;
  /** The sent line; null for an unexpected result line. */
  sent: SentLine | null;
  /** The result line taken; null for a missing line. */
  got: BankResultLine | null;
  /** The position of `got` in the result (0 based), or -1. */
  at: number;
  /** Rejected only: the channel's code. */
  code: string;
  note: MatchNote;
}

export interface MatchReport {
  /** Sent lines in their order, then unexpected lines in theirs. */
  lines: readonly LineMatch[];
  counts: Record<MatchState, number>;
  /** Sums in fils: sent lines by state, unexpected by their own. */
  sums: Record<MatchState, Fils>;
  /** True when every sent line is matched or rejected and nothing
   * unexpected came back. */
  complete: boolean;
}

const key = (r: { reference: string; account: string; fils: Fils }) =>
  `${r.reference}\u0000${r.account}\u0000${r.fils.toString()}`;

/** Why a sent line and a result line with one reference differ. */
function differs(a: SentLine, b: BankResultLine): MatchNote {
  if (a.account !== b.account) return "account-differs";
  return a.fils !== b.fils ? "amount-differs" : "";
}

export function matchResult(sent: readonly SentLine[],
  got: readonly BankResultLine[]): MatchReport {
  const free = new Map<string, number[]>();
  got.forEach((g, i) => {
    const k = key(g);
    free.set(k, [...(free.get(k) ?? []), i]);
  });
  const used = new Set<number>();
  const taken = new Set<string>();
  const first: LineMatch[] = sent.map((s): LineMatch => {
    const k = key(s);
    const i = free.get(k)?.shift();
    if (i === undefined) {
      const near = got.find((g, j) => !used.has(j) &&
        g.reference === s.reference && key(g) !== k);
      return { state: "missing", sent: s, got: null, at: -1, code: "",
        note: near === undefined ? "" : differs(s, near) };
    }
    used.add(i);
    taken.add(k);
    const g = got[i]!;
    return g.state === "paid"
      ? { state: "matched", sent: s, got: g, at: i, code: "", note: "" }
      : { state: "rejected", sent: s, got: g, at: i, code: g.code,
        note: "" };
  });
  const extra = got.flatMap((g, i): LineMatch[] => {
    if (used.has(i)) return [];
    const same = sent.find((s) => s.reference === g.reference);
    const note: MatchNote = taken.has(key(g)) ? "duplicate"
      : same === undefined ? "" : differs(same, g);
    return [{ state: "unexpected", sent: null, got: g, at: i, code: "",
      note }];
  });
  const lines = [...first, ...extra];
  const counts = { matched: 0, rejected: 0, missing: 0, unexpected: 0 };
  const zero = fils(0n);
  const sums: Record<MatchState, Fils> = { matched: zero, rejected: zero,
    missing: zero, unexpected: zero };
  for (const l of lines) {
    counts[l.state] += 1;
    sums[l.state] = add(sums[l.state], (l.sent ?? l.got)!.fils);
  }
  return { lines, counts, sums, complete: counts.missing === 0 &&
    counts.unexpected === 0 };
}
