import { GROUP_EMPLOYEES, entityOf } from "./data";
import {
  allRates,
  convertWithWorking,
  rateOn,
  sum,
  type Converted,
} from "./money";
import type {
  Ccy,
  Entity,
  EntitiesState,
  GJournal,
  GLine,
  MonthlyPay,
  PayCalendar,
  RateRow,
} from "./types";

/**
 * Who is in which entity, what they are paid, and the month's pay for
 * an entity converted at the right dates. Pure: rates, moves and pay
 * changes come in as state; nothing here reads a clock or a screen.
 */
type Ctx = Pick<EntitiesState, "rates" | "voids" | "moves" |
  "payChanges" | "edits">;

export const monthlyGross = (p: MonthlyPay): bigint =>
  p.basic + p.housing + p.transport;

/** The entity record with the person's saved calendar and letterhead
 * edits laid over it (the latest edit of that entity wins). */
export function entityNow(c: Pick<Ctx, "edits">, id: string)
  : Entity | undefined {
  const base = entityOf(id);
  if (base === undefined) return undefined;
  const last = [...c.edits].reverse().find((e) => e.entityId === id);
  return last === undefined ? base : { ...base,
    calendar: last.calendar, letterhead: last.letterhead };
}

export const cutOffDate = (month: string, cal: PayCalendar): string =>
  `${month}-${String(cal.cutOffDay).padStart(2, "0")}`;
export const payDate = (month: string, cal: PayCalendar): string =>
  `${month}-${String(cal.payDay).padStart(2, "0")}`;

/** The entity a person belongs to on a date, and the cost centre. A
 * person with no move is in their home entity. */
export function placeOf(c: Pick<Ctx, "moves">, personId: string,
  home: string, homeCentre: string, date: string)
  : { entityId: string; costCentre: string } {
  const done = c.moves.filter((m) => m.personId === personId &&
    m.effective <= date).sort((a, b) => a.effective === b.effective
    ? a.id.localeCompare(b.id) : a.effective.localeCompare(b.effective));
  const last = done.at(-1);
  return last === undefined ? { entityId: home, costCentre: homeCentre }
    : { entityId: last.to, costCentre: last.costCentre };
}

/** The pay a person has on a date: the latest change or move that
 * carries pay and has started, else their starting pay (null for a
 * person of the bank, whose pay is in the demo data). */
export function payOn(c: Pick<Ctx, "moves" | "payChanges">,
  personId: string, start: MonthlyPay | null, date: string)
  : MonthlyPay | null {
  const steps: { at: string; id: string; pay: MonthlyPay }[] = [
    ...c.payChanges.filter((x) => x.personId === personId)
      .map((x) => ({ at: x.from, id: x.id, pay: x.pay })),
    ...c.moves.filter((x) => x.personId === personId && x.pay !== null)
      .map((x) => ({ at: x.effective, id: x.id, pay: x.pay! })),
  ].filter((x) => x.at <= date).sort((a, b) => a.at === b.at
    ? a.id.localeCompare(b.id) : a.at.localeCompare(b.at));
  return steps.at(-1)?.pay ?? start;
}

/** A person who sits in an entity at a date, with the pay they have. */
export interface Member {
  personId: string;
  /** A person of the group (true) or of the bank moved in (false). */
  group: boolean;
  entityId: string;
  costCentre: string;
  pay: MonthlyPay;
}

/** Everyone in an entity on a date who has pay in this model: the
 * group's own people and bank people moved in (their move carries pay).
 * The bank's own roster is not listed here; it is the demo data. */
export function members(c: Ctx, entityId: string, date: string): Member[] {
  const out: Member[] = [];
  for (const g of GROUP_EMPLOYEES) {
    const at = placeOf(c, g.id, g.entityId, g.costCentre, date);
    const pay = payOn(c, g.id, g.pay, date);
    if (at.entityId === entityId && pay !== null) {
      out.push({ personId: g.id, group: true, entityId,
        costCentre: at.costCentre, pay });
    }
  }
  const bankIds = new Set(c.moves.map((m) => m.personId)
    .filter((id) => !GROUP_EMPLOYEES.some((g) => g.id === id)));
  for (const id of bankIds) {
    const at = placeOf(c, id, "e-bank", "", date);
    const pay = payOn(c, id, null, date);
    if (at.entityId === entityId && at.entityId !== "e-bank" &&
      pay !== null) {
      out.push({ personId: id, group: false, entityId,
        costCentre: at.costCentre, pay });
    }
  }
  return out;
}

/** Bank people who have left the bank for another entity by a date. */
export function movedOutOfBank(c: Pick<Ctx, "moves">, date: string)
  : string[] {
  const ids = new Set(c.moves.map((m) => m.personId)
    .filter((id) => !GROUP_EMPLOYEES.some((g) => g.id === id)));
  return [...ids].filter((id) =>
    placeOf(c, id, "e-bank", "", date).entityId !== "e-bank");
}

export interface PayLine {
  personId: string;
  costCentre: string;
  ccy: Ccy;
  gross: bigint;
  /** In the entity's base currency, at the cut-off date's rate. */
  accrued: bigint;
  /** In the entity's base currency, at the pay date's rate. */
  paid: bigint;
  /** Paid minus accrued: positive is a loss. */
  difference: bigint;
  /** The working at the pay date (the rate used, and where from). */
  working: Converted;
  accrual: Converted;
}

export interface EntityPay {
  entityId: string;
  month: string;
  base: Ccy;
  cutOff: string;
  payDate: string;
  lines: PayLine[];
  gross: bigint;
  accrued: bigint;
  paid: bigint;
  difference: bigint;
}

/** One entity's pay for a month: every person converted at the pay
 * date's rate, with the accrual at the cut-off rate for the realised
 * difference. A missing rate throws NoRate (money.ts). */
export function entityPay(c: Ctx, entityId: string, month: string)
  : EntityPay {
  const e = entityNow(c, entityId);
  if (e === undefined) throw new Error(`Unknown entity ${entityId}`);
  const cut = cutOffDate(month, e.calendar);
  const day = payDate(month, e.calendar);
  const lines = members(c, entityId, cut).map((m): PayLine => {
    const gross = monthlyGross(m.pay);
    const accrual = convertWithWorking(allRates(c), gross, m.pay.ccy,
      e.baseCcy, cut);
    const working = convertWithWorking(allRates(c), gross, m.pay.ccy,
      e.baseCcy, day);
    return { personId: m.personId, costCentre: m.costCentre,
      ccy: m.pay.ccy, gross, accrued: accrual.base, paid: working.base,
      difference: working.base - accrual.base, working, accrual };
  });
  return { entityId, month, base: e.baseCcy, cutOff: cut, payDate: day,
    lines, gross: sum(lines.map((l) => l.gross)),
    accrued: sum(lines.map((l) => l.accrued)),
    paid: sum(lines.map((l) => l.paid)),
    difference: sum(lines.map((l) => l.difference)) };
}

const foreignOf = (c: Ctx, w: Converted, ccy: Ccy, base: Ccy)
  : GLine["foreign"] => ccy === base ? null : { ccy, amount: w.foreign,
  rateMicro: w.fromRate, rateDate: rateDateOf(allRates(c), ccy, w.date),
  rateRow: w.fromRow };

/** The date of the row that was in force (not the date asked for). */
export function rateDateOf(rates: readonly RateRow[], ccy: Ccy,
  date: string): string {
  const r = rateOn(rates, ccy, date);
  return r === "aed" ? date : r.date;
}

/** The two journals of a month of pay: the accrual at the cut-off
 * date's rate, then the payment at the pay date's rate with the
 * realised difference as its own line. Each balances in base. */
export function payJournals(c: Ctx, p: EntityPay, id: string)
  : GJournal[] {
  const accrual: GJournal = { id: `${id}-a`, entityId: p.entityId,
    date: p.cutOff, source: id, pairId: null,
    memo: `Pay for ${p.month}: accrued at the cut-off rate`,
    lines: p.lines.flatMap((l): GLine[] => [
      { account: "6010", debit: l.accrued, credit: 0n, note: l.personId,
        foreign: foreignOf(c, l.accrual, l.ccy, p.base) },
      { account: "2310", debit: 0n, credit: l.accrued, note: l.personId,
        foreign: foreignOf(c, l.accrual, l.ccy, p.base) }]) };
  const loss = p.difference;
  const lines: GLine[] = [
    { account: "2310", debit: p.accrued, credit: 0n, note: "", foreign: null },
    { account: "1095", debit: 0n, credit: p.paid,
      note: "", foreign: null }];
  if (loss > 0n) {
    lines.splice(1, 0, { account: "7910", debit: loss, credit: 0n,
      note: "Realised difference (loss)", foreign: null });
  } else if (loss < 0n) {
    lines.splice(1, 0, { account: "7910", debit: 0n, credit: -loss,
      note: "Realised difference (gain)", foreign: null });
  }
  const payment: GJournal = { id: `${id}-b`, entityId: p.entityId,
    date: p.payDate, source: id, pairId: null,
    memo: `Pay for ${p.month}: paid at the pay date's rate`, lines };
  return [accrual, payment];
}

/** A journal balances when debits equal credits. */
export const balanced = (j: GJournal): boolean =>
  sum(j.lines.map((l) => l.debit)) === sum(j.lines.map((l) => l.credit));
