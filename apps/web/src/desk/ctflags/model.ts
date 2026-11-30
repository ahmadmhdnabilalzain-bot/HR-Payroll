import { fils, type Fils } from "@payroll/engine";
import { accountOf } from "../../ledger/accounts";
import type { Journal } from "../../ledger/derive";
import type { Viewer } from "../ctx";
import { entriesOf, lastEntry, type DeskSlice } from "../log";
import { disallowedFlags, disallowedTotal, totalsByRule,
  type ExpenseLine, type Flag } from "./flags";
import { IDEA } from "./id";
import { RULES, type Rule } from "./rules";
import { SAMPLE_LINES } from "./seed";

export { IDEA };

const FINANCE = ["finance_officer", "accountant"] as const;

/** HR, the General manager, and the finance and accountant seats. Never
 * IT (no pay), never a read-only seat. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly &&
  v.role !== "it" && (v.role === "hr" || v.role === "gm" ||
  v.grants.some((g) => (FINANCE as readonly string[]).includes(g)));

/** The ledger's expense lines of the rules' accounts, from the journals
 * posted within the period (account codes only; the journal's own
 * memo and notes are never read). */
export function linesOf(journals: readonly Journal[], from: string,
  to: string, rules: readonly Rule[] = RULES): ExpenseLine[] {
  const codes = new Set(rules.flatMap((r) => r.accounts));
  const out: ExpenseLine[] = [];
  for (const j of journals) {
    if (j.postingDate < from || j.postingDate > to) continue;
    for (const l of j.lines) {
      if (!codes.has(l.account)) continue;
      if (accountOf(l.account)?.type !== "expense") continue;
      out.push({ id: `${j.id}:${String(l.no)}`, ref: j.number,
        account: l.account, amount: fils(l.debit - l.credit), on:
        j.postingDate, tag: null, origin: "ledger" });
    }
  }
  return out;
}

export type FlagState = "look" | "reviewed" | "booked";

export interface Row {
  flag: Flag;
  state: FlagState;
  taskId: string | null;
}

export interface Picture {
  read: number;
  flags: Flag[];
  rows: Row[];
  total: Fils;
  byRule: ReturnType<typeof totalsByRule>;
}

/** What the screen shows: the ledger's lines plus the sample lines. */
export function picture(ledgerLines: readonly ExpenseLine[],
  s: DeskSlice, rules: readonly Rule[] = RULES,
  sample: readonly ExpenseLine[] = SAMPLE_LINES): Picture {
  const lines = [...ledgerLines, ...sample];
  const flags = disallowedFlags(lines, rules);
  const done = entriesOf(s, IDEA, "ctflag-ok");
  const rows = flags.map((flag): Row => {
    const ask = lastEntry(s, IDEA, "ctflag-ask", flag.line.id);
    const ok = done.some((e) => e.ref === flag.line.id);
    return { flag, taskId: ask === null ? null : String(ask.data["taskId"]),
      state: ok ? "reviewed" : ask !== null ? "booked" : "look" };
  });
  return { read: lines.length, flags, rows,
    total: disallowedTotal(flags), byRule: totalsByRule(flags, rules) };
}

export const toLookAt = (p: Picture): Row[] =>
  p.rows.filter((r) => r.state === "look");
