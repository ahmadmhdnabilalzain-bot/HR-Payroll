import { fils, type TrialBalance } from "@payroll/engine";
import { sumExplain, type Part } from "../components/explain/sum";
import { money, type Explanation } from "../components/explain/types";
import { accountLines, type Journal } from "./derive";
import type { Say } from "./words";

/** Which column of the trial balance a working is for. */
export type Side = "debit" | "credit";

const RULE = { status: "convention", statusLabel: null,
  citation: null } as const;

/** The working behind the trial balance's column totals: each
 * account's figure, added up exactly. */
export function trialTotalExplain(say: Say, tb: TrialBalance,
  side: Side, acct: (code: string) => string): Explanation {
  const title = say(side === "debit" ? "t.ex.debit" : "t.ex.credit");
  const parts: Part[] = tb.rows.flatMap((r) => {
    const v = side === "debit" ? r.debit : r.credit;
    return v === null || v === 0n ? [] : [{ text: r.accountCode === null
      ? r.name : acct(r.accountCode), value: money(fils(v)) }];
  });
  return sumExplain({ id: `ledger-trial:${side}`, title,
    subject: say("t.title"), summary: say("t.ex.total"),
    resultLabel: title, parts,
    rules: [{ text: say("t.ex.rule"), ...RULE }],
    notComputed: [say("t.ex.notComputed")], scope: say("t.ex.scope") });
}

/** The working behind one account's debit or credit: every posted
 * journal line, added up to the figure the row shows. */
export function trialRowExplain(say: Say, journals: readonly Journal[],
  code: string, side: Side, acct: (code: string) => string)
  : Explanation {
  const title = say(side === "debit" ? "t.ex.debit" : "t.ex.credit");
  const parts: Part[] = accountLines(journals, code).flatMap((l) => {
    const v = side === "debit" ? l.line.debit : l.line.credit;
    return v === 0n ? [] : [{ text: `${l.journal.number} ${l.journal.memo}`
      .trim(), value: money(fils(v)) }];
  });
  return sumExplain({ id: `ledger-trial:${code}:${side}`, title,
    subject: acct(code), summary: say("t.ex.row", { account: acct(code) }),
    resultLabel: title, parts,
    rules: [{ text: say("t.ex.rule"), ...RULE }],
    notComputed: [say("t.ex.notComputed")], scope: say("t.ex.scope") });
}
