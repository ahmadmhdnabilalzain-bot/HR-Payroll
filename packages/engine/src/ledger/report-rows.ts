import {
  STAFF_COST_LABEL,
  type AccountFact,
  type AccountLabel,
  type AccountSums,
} from "./report-types";

export interface Entry {
  fact: AccountFact;
  sums: AccountSums;
}

/** The label of an account row; `masked` says an amount is withheld. */
export function labelOf(f: AccountFact, masked: boolean): AccountLabel {
  return { accountCode: f.code, name: f.name, nameAr: f.nameAr,
    type: f.type, accountClass: f.accountClass, masked };
}

/** The facts of the accounts that have sums, in code order. */
export function entriesOf(facts: readonly AccountFact[],
  sums: readonly AccountSums[]): Entry[] {
  const byCode = new Map(facts.map((f) => [f.code, f]));
  const out: Entry[] = [];
  for (const s of sums) {
    const fact = byCode.get(s.code);
    if (fact !== undefined) out.push({ fact, sums: s });
  }
  return out.sort((a, b) => a.fact.code < b.fact.code ? -1 : 1);
}

/**
 * One row per entry. A reader without the grant gets a single staff-cost
 * row where the first pay-confidential account would have stood, and
 * none for the others.
 */
export function rowsOf<T>(entries: readonly Entry[], canSeePay: boolean,
  build: (e: Entry) => T, staff: (label: AccountLabel) => T): T[] {
  const out: T[] = [];
  let staffDone = false;
  for (const e of entries) {
    if (!canSeePay && e.fact.accountClass === "pay-confidential") {
      if (!staffDone) {
        out.push(staff({ ...STAFF_COST_LABEL, masked: true }));
        staffDone = true;
      }
    } else out.push(build(e));
  }
  return out;
}
