import { ENTITIES, GROUP_EMPLOYEES } from "./data";
import { MICRO, NoRate, rateOn, type Converted } from "./money";
import { entityPay, type EntityPay, type PayLine } from "./pay";
import {
  CURRENCIES,
  MAIN_ENTITY,
  isCcy,
  type Ccy,
  type EntitiesState,
  type GJournal,
  type RateRow,
} from "./types";

/**
 * Pure helpers of the rates, group pay and ledger screens: nothing
 * here reads a clock, a screen or the store.
 */
export const RATE_CCYS: readonly Ccy[] = CURRENCIES.filter(
  (c) => c !== "AED");

export type RateStatus = "force" | "superseded" | "voided" | "later";

/** In force today, superseded by a newer row, voided, or dated later. */
export function rateStatus(all: readonly RateRow[], r: RateRow,
  today: string): RateStatus {
  if (r.voided !== null) return "voided";
  if (r.date > today) return "later";
  const now = rateOn(all, r.ccy, today);
  return now !== "aed" && now.id === r.id ? "force" : "superseded";
}

/** Newest first (the date, then the row id), one currency or all. */
export function filterRates(all: readonly RateRow[], ccy: string)
  : RateRow[] {
  return all.filter((r) => ccy === "all" || r.ccy === ccy)
    .sort((a, b) => a.date === b.date ? b.id.localeCompare(a.id)
      : b.date.localeCompare(a.date));
}

/** The rate in force today for each currency; null where none is. */
export function latestPerCurrency(all: readonly RateRow[], today: string)
  : { ccy: Ccy; row: RateRow | null }[] {
  return RATE_CCYS.map((ccy) => {
    try {
      const r = rateOn(all, ccy, today);
      return { ccy, row: r === "aed" ? null : r };
    } catch (e) {
      if (e instanceof NoRate) return { ccy, row: null };
      throw e;
    }
  });
}

/** "1,250.5" to 125050n; null when it is not an amount of at most two
 * decimals. An empty text is zero. */
export function parseMinorText(text: string): bigint | null {
  const t = text.replace(/,/g, "").trim();
  if (t === "") return 0n;
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(t);
  if (m === null) return null;
  return BigInt(m[1] ?? "0") * 100n + BigInt((m[2] ?? "").padEnd(2, "0")
    || "0");
}

export interface PaySetInput { ccy: string; basic: string; housing: string;
  transport: string; from: string; reason: string }

/** Why a pay currency change cannot be saved, or null (key of words). */
export function whyNotPaySet(i: PaySetInput): string | null {
  if (!isCcy(i.ccy)) return "b.set.errCcy";
  const b = parseMinorText(i.basic);
  if (b === null || b <= 0n) return "b.set.errBasic";
  if (parseMinorText(i.housing) === null ||
    parseMinorText(i.transport) === null) return "b.set.errLines";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.from)) return "b.set.errFrom";
  if (i.reason.trim().length < 3) return "b.set.errReason";
  return null;
}

/** The entities that keep their own books here (not the bank). */
export const GROUP_ONLY = ENTITIES.filter((e) => e.id !== MAIN_ENTITY);

/** The entity the picker starts on: the active one, or the first
 * group entity for "all" (and for the bank when `bank` is false). */
/**
 * The entity a ledger page opens on, or null when the seat may not see
 * it. A limited seat sees its own entity only: a request for any other
 * entity is refused (null), not quietly moved to its own.
 */
export function entityGate(requested: string | undefined, active: string,
  scope: string | null): string | null {
  if (scope !== null) {
    return requested === undefined || requested === scope ? scope : null;
  }
  return startEntity(requested ?? active, true);
}

export function startEntity(active: string, bank: boolean): string {
  const ok = ENTITIES.some((e) => e.id === active) &&
    (bank || active !== MAIN_ENTITY);
  return ok ? active : GROUP_ONLY[0]?.id ?? MAIN_ENTITY;
}

export interface PersonPay { pay: EntityPay; line: PayLine }

/** The month's pay line of a person, in whichever group entity they
 * are paid; null when they are in none or a rate is missing. */
export function findPayLine(es: EntitiesState, personId: string,
  month: string): PersonPay | null {
  for (const e of GROUP_ONLY) {
    try {
      const pay = entityPay(es, e.id, month);
      const line = pay.lines.find((l) => l.personId === personId);
      if (line !== undefined) return { pay, line };
    } catch (x) {
      if (!(x instanceof NoRate)) throw x;
    }
  }
  return null;
}

/** True when the id is one of the group's own people. */
export const isGroupPerson = (id: string): boolean =>
  GROUP_EMPLOYEES.some((g) => g.id === id);

/** The entity that holds the other half of a recharge pair. */
export function otherHalf(es: EntitiesState, j: GJournal)
  : { id: string; entityId: string } | null {
  if (j.pairId === null) return null;
  const all = es.recharges.flatMap((r) => r.journals);
  const hit = all.find((x) => x.id === j.pairId);
  return hit === undefined ? null : { id: hit.id, entityId: hit.entityId };
}

/** The pay post a journal came from, or undefined for a recharge. */
export const postOf = (es: EntitiesState, j: GJournal) =>
  es.posts.find((p) => p.id === j.source);

/** The rate a conversion used, as one figure (dirhams, or the cross
 * rate between two other currencies), with the row it came from. */
export function usedRate(all: readonly RateRow[], w: Converted)
  : { micro: bigint; row: RateRow } | null {
  if (w.from === w.to) return null;
  const id = w.fromRow ?? w.toRow;
  const row = all.find((r) => r.id === id);
  if (row === undefined) return null;
  const micro = (2n * w.fromRate * MICRO + w.toRate) / (2n * w.toRate);
  return { micro, row };
}

/** A month of an entity's pay, or the currency with no rate. */
export function payOrMissing(es: EntitiesState, entityId: string,
  month: string): EntityPay | { missing: Ccy; date: string } {
  try {
    return entityPay(es, entityId, month);
  } catch (e) {
    if (e instanceof NoRate) return { missing: e.ccy, date: e.date };
    throw e;
  }
}
