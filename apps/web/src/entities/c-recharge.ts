import { GROUP_CHART } from "./data";
import { rechargeJournals, whyNotRecharge, type RechargeInput } from "./ic";
import {
  NoRate,
  allRates,
  convertWithWorking,
  rateText,
  sum,
  type Converted,
} from "./money";
import { entityNow } from "./pay";
import type { Ccy, EntitiesState, GJournal } from "./types";

/**
 * Pure helpers of the Recharges screen: the live preview of the pair
 * (never posted), the reason it cannot be shown, and the working of one
 * converted half for the explain drawer.
 */
export type Preview =
  | { kind: "pair"; journals: GJournal[] }
  | { kind: "none"; reason: string;
    missing: { ccy: Ccy; date: string } | null };

export function previewRecharge(e: EntitiesState, i: RechargeInput)
  : Preview {
  const why = whyNotRecharge(i);
  if (why !== null) return { kind: "none", reason: why, missing: null };
  try {
    return { kind: "pair", journals: rechargeJournals(e, i, "preview") };
  } catch (x) {
    if (x instanceof NoRate) {
      return { kind: "none", reason: "", missing: { ccy: x.ccy,
        date: x.date } };
    }
    throw x;
  }
}

export const accountName = (code: string, lang: "en" | "ar"): string =>
  GROUP_CHART.find((a) => a.code === code)?.name[lang] ?? code;

/** The working of one half of a recharge, from the rates in force. */
export function workingOf(e: EntitiesState, entityId: string,
  i: Pick<RechargeInput, "amount" | "ccy" | "date">): Converted {
  const base = entityNow(e, entityId)!.baseCcy;
  return convertWithWorking(allRates(e), i.amount, i.ccy, base, i.date);
}

/** Where the rate row came from (its typed source), or "". */
export const sourceOf = (e: EntitiesState, row: string | null): string =>
  row === null ? "" : allRates(e).find((r) => r.id === row)?.source ?? "";

export const rateLabel = (micro: bigint): string => rateText(micro);

/** Every journal of a pair has equal debits and credits. */
export const pairBalances = (js: readonly GJournal[]): boolean =>
  js.every((j) => sum(j.lines.map((l) => l.debit)) ===
    sum(j.lines.map((l) => l.credit)));
