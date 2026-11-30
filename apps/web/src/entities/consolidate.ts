import { ENTITIES } from "./data";
import {
  allRates,
  convertWithWorking,
  sum,
  type Converted,
} from "./money";
import {
  entityNow,
  entityPay,
  members,
  movedOutOfBank,
  payDate,
} from "./pay";
import { MAIN_ENTITY, type EntitiesState } from "./types";

/**
 * The "All entities" view: headcount and the month's payroll cost per
 * entity, each converted to dirhams at its pay date's rate, and a total
 * with every step explainable. The bank's own figures come in from the
 * demo data (the headline company) and are never recomputed here.
 */
export interface MainFigures {
  headcount: number;
  /** The bank's gross pay for the month, in fils. */
  grossFils: bigint;
}

export interface ConsolRow {
  entityId: string;
  headcount: number;
  /** The month's gross in the entity's own base currency. */
  costBase: bigint;
  baseCcy: string;
  /** The same in dirhams, with the working. */
  costAed: bigint;
  working: Converted | null;
  /** Of the headcount, how many are paid in a currency other than the
   * entity's own. */
  foreignPaid: number;
}

export interface Consolidated {
  month: string;
  rows: ConsolRow[];
  headcount: number;
  costAed: bigint;
}

type Ctx = Pick<EntitiesState, "rates" | "voids" | "moves" |
  "payChanges" | "edits">;

export function consolidate(c: Ctx, month: string, main: MainFigures)
  : Consolidated {
  const bank = entityNow(c, MAIN_ENTITY)!;
  const bankDay = payDate(month, bank.calendar);
  const rows: ConsolRow[] = ENTITIES.map((e): ConsolRow => {
    if (e.id === MAIN_ENTITY) {
      const out = movedOutOfBank(c, bankDay).length;
      return { entityId: e.id, headcount: main.headcount - out,
        costBase: main.grossFils, baseCcy: e.baseCcy,
        costAed: main.grossFils, working: null, foreignPaid: 0 };
    }
    const p = entityPay(c, e.id, month);
    const w = convertWithWorking(allRates(c), p.gross > 0n ? p.paid : 0n,
      p.base, "AED", p.payDate);
    return { entityId: e.id,
      headcount: members(c, e.id, p.cutOff).length, costBase: p.paid,
      baseCcy: e.baseCcy, costAed: w.base, working: w,
      foreignPaid: p.lines.filter((l) => l.ccy !== p.base).length };
  });
  return { month, rows,
    headcount: rows.reduce((n, r) => n + r.headcount, 0),
    costAed: sum(rows.map((r) => r.costAed)) };
}
