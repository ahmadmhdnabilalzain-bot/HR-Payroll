import { ledgerFils } from "@payroll/engine";
import { accountsFor, type Mode } from "../ledger/accounts";
import type { Journal } from "../ledger/derive";
import { keyState, type Draft, type LedgerEvent } from "../ledger/state";
import type { CtView } from "./ct";

/**
 * The corporate tax provision: one journal per tax period, proposed from
 * the register and posted through the ledger's own journal engine. The
 * journal is a manual journal (prepared, then signed by a second person),
 * so the period lock, the balance check and the trial balance all apply
 * unchanged. Its key makes it post once: the engine refuses a second
 * proposal while the first is waiting or signed (ledger/state.ts), and a
 * declined one may be proposed again.
 *
 * The amount is the tax after relief to date, from the register at the
 * time it is proposed. Dr 8010 Corporate tax expense, Cr 2020 Accrued
 * expenses (the chart has no corporate tax payable account). Corporate
 * tax expense exists in books mode only; a financial-services book
 * (mode S) has no such account, so the provision is not available there.
 */
export const CT_EXPENSE = "8010";
export const CT_PAYABLE = "2020";

export const provisionKey = (periodStart: string): string =>
  `ct-provision:${periodStart}`;

export type Provision =
  | { kind: "not-available" }
  | { kind: "nothing" }
  | { kind: "open"; amount: bigint }
  | { kind: "waiting"; seq: number; amount: bigint }
  | { kind: "signed"; seq: number; amount: bigint; number: string | null }
  | { kind: "declined"; seq: number };

/** The provision as the register and the ledger now stand, in this
 * company's book mode (the expense account is books mode only). */
export function provisionOf(v: CtView, log: readonly LedgerEvent[],
  journals: readonly Journal[], mode: Mode): Provision {
  const codes = accountsFor(mode).map((a) => a.code);
  if (!codes.includes(CT_EXPENSE) || !codes.includes(CT_PAYABLE)) {
    return { kind: "not-available" };
  }
  const amount = v.result.taxAfterRelief;
  if (amount === null || amount <= 0n) return { kind: "nothing" };
  const k = keyState(log, provisionKey(v.period.start));
  if (k.state === "none") return { kind: "open", amount };
  if (k.state === "declined") return { kind: "declined", seq: k.seq };
  if (k.state === "waiting") return { kind: "waiting", seq: k.seq, amount };
  const j = journals.find((x) => x.id === `man:${k.seq}`);
  return { kind: "signed", seq: k.seq, amount, number: j?.number ?? null };
}

/** The draft the register proposes: its figure to both accounts. */
export function provisionDraft(v: CtView, asOf: string, amount: bigint,
  words: { memo: string; reason: string; debit: string; credit: string })
  : Draft {
  return {
    date: asOf,
    memo: words.memo,
    reason: words.reason,
    key: provisionKey(v.period.start),
    lines: [
      { account: CT_EXPENSE, debit: ledgerFils(amount),
        credit: ledgerFils(0n), note: words.debit },
      { account: CT_PAYABLE, debit: ledgerFils(0n),
        credit: ledgerFils(amount), note: words.credit },
    ],
  };
}
