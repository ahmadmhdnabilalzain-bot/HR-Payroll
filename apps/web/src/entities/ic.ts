import { GROUP_CHART, entityOf } from "./data";
import { allRates, convertWithWorking, sum } from "./money";
import { entityNow, rateDateOf } from "./pay";
import type {
  Ccy,
  EntitiesState,
  GJournal,
  GLine,
  Recharge,
} from "./types";

/**
 * A recharge between two entities is posted as a PAIR of journals, one
 * in each entity's own books and base currency (the foreign amount of
 * the agreed currency kept on the line). The charging entity books a
 * receivable and recharge income; the charged entity books the cost and
 * a payable. Pure; a missing rate throws NoRate (money.ts).
 */
type Ctx = Pick<EntitiesState, "rates" | "voids" | "edits">;

export interface RechargeInput {
  from: string;
  to: string;
  date: string;
  ccy: Ccy;
  amount: bigint;
  memo: string;
}

export function rechargeJournals(c: Ctx, r: RechargeInput, id: string)
  : GJournal[] {
  const side = (entityId: string, debit: string, credit: string,
    other: string, pair: string): GJournal => {
    const e = entityNow(c, entityId)!;
    const w = convertWithWorking(allRates(c), r.amount, r.ccy, e.baseCcy,
      r.date);
    const foreign: GLine["foreign"] = r.ccy === e.baseCcy ? null
      : { ccy: r.ccy, amount: r.amount, rateMicro: w.fromRate,
        rateDate: rateDateOf(allRates(c), r.ccy, r.date), rateRow: w.fromRow };
    return { id: `${id}-${entityId}`, entityId, date: r.date,
      memo: `${r.memo} (${other})`, source: id, pairId: pair,
      lines: [{ account: debit, debit: w.base, credit: 0n, note: r.memo,
        foreign }, { account: credit, debit: 0n, credit: w.base,
        note: r.memo, foreign }] };
  };
  const named = (entityId: string): string =>
    entityOf(entityId)?.name.en ?? entityId;
  return [
    side(r.from, "1600", "4900", `charged to ${named(r.to)}`,
      `${id}-${r.to}`),
    side(r.to, "6900", "2600", `charged by ${named(r.from)}`,
      `${id}-${r.from}`),
  ];
}

/** Why a recharge cannot be recorded, or null. */
export function whyNotRecharge(i: RechargeInput): string | null {
  if (i.from === i.to) return "e.err.rcSame";
  if (i.amount <= 0n) return "e.err.rcAmount";
  if (i.memo.trim().length < 3) return "e.err.rcMemo";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.date)) return "e.err.rcDate";
  return null;
}

/** Every posted journal of an entity: its pay posts and the halves of
 * recharges it is a side of, oldest first. */
export function journalsOf(s: Pick<EntitiesState, "posts" | "recharges">,
  entityId: string): GJournal[] {
  const all = [...s.posts.flatMap((p) => p.journals),
    ...s.recharges.flatMap((r) => r.journals)];
  return all.filter((j) => j.entityId === entityId)
    .sort((a, b) => a.date === b.date ? a.id.localeCompare(b.id)
      : a.date.localeCompare(b.date));
}

export interface TrialRow {
  account: string;
  debit: bigint;
  credit: bigint;
}

/** The trial balance of an entity in its base currency. */
export function trialBalance(js: readonly GJournal[]): TrialRow[] {
  return GROUP_CHART.map((a) => ({ account: a.code,
    debit: sum(js.flatMap((j) => j.lines).filter((l) =>
      l.account === a.code).map((l) => l.debit)),
    credit: sum(js.flatMap((j) => j.lines).filter((l) =>
      l.account === a.code).map((l) => l.credit)) }))
    .filter((r) => r.debit !== 0n || r.credit !== 0n);
}

export type { Recharge };
