/**
 * Multi-entity and multi-currency (LEDGER 24cv rows 11 and 12, 24cx).
 * Every amount here is an integer in the currency's minor unit (two
 * decimals for all eight currencies shown), never a float. The group is
 * extra fictional entities beside the demo bank; none of this is read
 * unless "Group view" is on (Setup), so the default story is unchanged.
 */

/** The currencies the product shows. AED is the default. */
export const CURRENCIES = ["AED", "USD", "EUR", "GBP", "SAR", "INR", "PKR",
  "PHP"] as const;
export type Ccy = (typeof CURRENCIES)[number];

export const isCcy = (v: string): v is Ccy =>
  (CURRENCIES as readonly string[]).includes(v);

export interface Bi { en: string; ar: string }

/** The demo bank (the headline company) is always this entity. */
export const MAIN_ENTITY = "e-bank";
/** The "All entities" view of the switcher. */
export const ALL = "all";

export interface PayCalendar {
  /** Day of the month the month's pay is counted to. */
  cutOffDay: number;
  /** Day of the month the money is paid. */
  payDay: number;
}

export interface Letterhead {
  line1: Bi;
  line2: Bi;
  phone: string;
  email: string;
  footer: Bi;
}

export interface CostCentre { code: string; name: Bi }

/** One legal entity: one trade licence, one currency. */
export interface Entity {
  id: string;
  name: Bi;
  /** Fictional trade licence number. */
  licence: string;
  authority: Bi;
  baseCcy: Ccy;
  calendar: PayCalendar;
  /** Fictional establishment number of the salary file. */
  wpsEstablishment: string;
  bank: string;
  letterhead: Letterhead;
  costCentres: readonly CostCentre[];
}

/** A person of a group entity (the bank's 31 live in the demo data). */
export interface GroupEmployee {
  id: string;
  name: Bi;
  job: Bi;
  entityId: string;
  costCentre: string;
  /** Monthly pay lines in the person's pay currency. */
  pay: MonthlyPay;
}

export interface MonthlyPay {
  ccy: Ccy;
  basic: bigint;
  housing: bigint;
  transport: bigint;
}

/**
 * One row of the rates table: 1 unit of `ccy` in dirhams, on `date`.
 * Data the Finance officer types; there is no live feed. `rateMicro` is
 * the rate times 1,000,000 (six decimals).
 */
export interface RateRow {
  id: string;
  ccy: Ccy;
  date: string;
  rateMicro: bigint;
  /** Where the person got it (free text, required). */
  source: string;
  by: string;
  on: string;
  /** A sample row of the demo, not typed in this session. */
  sample: boolean;
  voided: { by: string; on: string; reason: string } | null;
}

export interface RateVoid { id: string; by: string; on: string;
  reason: string }

/** A recorded move of a person between entities. */
export interface StaffMove {
  id: string;
  personId: string;
  from: string;
  to: string;
  /** ISO date the move takes effect. */
  effective: string;
  reason: string;
  costCentre: string;
  /** New pay when the move changes it; null keeps the old pay. */
  pay: MonthlyPay | null;
  by: string;
  on: string;
}

/** One side of a journal line, in the entity's base currency. When the
 * line came from another currency the foreign amount is kept beside it. */
export interface GLine {
  account: string;
  debit: bigint;
  credit: bigint;
  note: string;
  foreign: { ccy: Ccy; amount: bigint; rateMicro: bigint;
    rateDate: string; rateRow: string | null } | null;
}

export interface GJournal {
  id: string;
  entityId: string;
  date: string;
  memo: string;
  /** What posted it: a pay post or a recharge. */
  source: string;
  /** The other half of a recharge pair, or null. */
  pairId: string | null;
  lines: GLine[];
}

/** A recharge between two entities, posted as a pair of journals. */
export interface Recharge {
  id: string;
  /** The entity that charges (owed the money). */
  from: string;
  /** The entity that is charged (owes it). */
  to: string;
  date: string;
  /** The currency the two entities agreed the recharge in. */
  ccy: Ccy;
  amount: bigint;
  memo: string;
  by: string;
  on: string;
  /** The pair: the charging entity's journal, then the charged one's. */
  journals: GJournal[];
}

/** Month of group pay posted for one entity. */
export interface PayPost {
  id: string;
  entityId: string;
  /** `YYYY-MM`. */
  month: string;
  by: string;
  on: string;
  /** The accrual at the cut-off rate, then the payment at the pay
   * date's rate with the realised difference. */
  journals: GJournal[];
  /** Total realised difference in the entity's base currency
   * (positive: a loss). */
  difference: bigint;
}

/** A person's pay currency or pay changed from a date. */
export interface PayChange {
  id: string;
  personId: string;
  from: string;
  pay: MonthlyPay;
  reason: string;
  by: string;
  on: string;
}

/** The entity record a person has edited (profile and letterhead). */
export interface ProfileEdit {
  seq: number;
  entityId: string;
  letterhead: Letterhead;
  calendar: PayCalendar;
  by: string;
  on: string;
}

export interface EntitiesState {
  /** The Setup switch. Off: nothing of the group shows. */
  groupView: boolean;
  /** The entity the top bar shows: an id or "all". */
  active: string;
  /** Rows typed in this session; the sample rows are in data.ts. */
  rates: RateRow[];
  /** Rows voided (sample or typed), with the reason; rows stay. */
  voids: RateVoid[];
  moves: StaffMove[];
  recharges: Recharge[];
  posts: PayPost[];
  payChanges: PayChange[];
  edits: ProfileEdit[];
  /** Seat limits: a seat id (see SCOPED_SEATS) to the one entity it may
   * see. A seat with no entry sees the whole group. */
  scopes: Record<string, string>;
  seq: number;
}

export interface EntitiesSlice { entities: EntitiesState }
