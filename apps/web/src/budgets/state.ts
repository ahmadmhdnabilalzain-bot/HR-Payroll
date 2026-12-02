import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { GrantId } from "../nav/seats";
import { maySign, mayViewPayCost, mayWork, seatOfState, type Seat }
  from "./access";
import { rowsOfCc, sumRow, withCc } from "./calc";
import { isBudgetAccount, isPayAccount } from "./chart";
import {
  BUDGETS_INITIAL,
  isFils,
  isRow,
  type Budget,
  type BudgetsSlice,
  type BudgetsState,
  type Reason,
  type Row,
  type Settings,
} from "./model";
import {
  budgetOf,
  inForce,
  nextVersion,
  openOf,
  world,
} from "./world";

/** What a person saves for one cost centre: an account and 12 months. */
export interface RowInput { account: string; months: number[] }

export type BudgetsAction =
  | { type: "bud-new"; year: number; by: string; on: string }
  | { type: "bud-cc-save"; id: string; cc: string; rows: RowInput[];
    by: string }
  | { type: "bud-submit"; id: string; by: string }
  | { type: "bud-takeback"; id: string; by: string }
  | { type: "bud-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "bud-discard"; id: string; by: string }
  | { type: "bud-reason"; year: number; cc: string; account: string;
    period: string; text: string; by: string; on: string }
  | { type: "bud-reason-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "bud-settings"; settings: Settings; by: string };

export const BUDGETS_TYPES = ["bud-new", "bud-cc-save", "bud-submit",
  "bud-takeback", "bud-decide", "bud-discard", "bud-reason",
  "bud-reason-decide", "bud-settings"] as const;

type Host = BudgetsSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);
const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;
const PERIOD = /^(\d{4})-(0[1-9]|1[0-2])$/;

const swap = <T extends { id: string }>(xs: T[], id: string,
  f: (x: T) => T): T[] => xs.map((x) => x.id === id ? f(x) : x);

/** The rows a person may save: known accounts, 12 whole-fils months,
 * no account twice; an all-zero row is dropped. Null: refuse. */
function rowsOk(rows: readonly RowInput[], payOk: boolean):
  [string, Row][] | null {
  if (rows.length > 300) return null;
  const seen = new Set<string>();
  const out: [string, Row][] = [];
  for (const r of rows) {
    if (!isBudgetAccount(r.account) || seen.has(r.account) ||
      !isRow(r.months) || (!payOk && isPayAccount(r.account))) return null;
    seen.add(r.account);
    if (sumRow(r.months) > 0) out.push([r.account, r.months]);
  }
  return out;
}

function saveCc(b: Budget, cc: string, rows: [string, Row][],
  payOk: boolean): Record<string, Row> {
  // Pay rows a seat may not see stay as they are.
  const keep = payOk ? [] : rowsOfCc(b.cells, cc)
    .filter(([a]) => isPayAccount(a));
  return withCc(b.cells, cc, [...rows, ...keep]);
}

const settingsOk = (s: Settings): Settings | null =>
  Number.isInteger(s.pct) && s.pct >= 1 && s.pct <= 100 &&
  isFils(s.minFils) && typeof s.reasonSignOff === "boolean"
    ? { pct: s.pct, minFils: s.minFils, reasonSignOff: s.reasonSignOff }
    : null;

export function reduceBudgets<S extends Host>(s: S, a: BudgetsAction): S {
  const p = s.budgets;
  const seat = seatOfState(s);
  const set = (next: Partial<BudgetsState>): S =>
    ({ ...s, budgets: { ...p, ...next } });
  if (!mayWork(seat)) return s;
  const w = world(p);
  const mine = (id: string): Budget | undefined =>
    p.budgets.find((x) => x.id === id);
  switch (a.type) {
    case "bud-new": {
      if (!Number.isInteger(a.year) || a.year < 2000 || a.year > 2100 ||
        openOf(w, a.year) !== undefined) return s;
      const from = inForce(w, a.year);
      const id = `bud-${p.next.budget}`;
      return set({ budgets: [...p.budgets, { id, year: a.year,
        version: nextVersion(w, a.year),
        state: "draft", cells: from === undefined ? {} : { ...from.cells },
        by: a.by, on: a.on, submittedBy: null, decidedBy: null,
        decidedOn: null, decideReason: "" }],
      next: { ...p.next, budget: p.next.budget + 1 } });
    }
    case "bud-cc-save": {
      const b = mine(a.id);
      const cc = clean(a.cc, 80);
      const rows = rowsOk(a.rows, mayViewPayCost(seat));
      if (b === undefined || b.state !== "draft" || b.by !== a.by ||
        cc === "" || rows === null) return s;
      return set({ budgets: swap(p.budgets, a.id, (x) => ({ ...x,
        cells: saveCc(x, cc, rows, mayViewPayCost(seat)) })) });
    }
    case "bud-submit": {
      const b = mine(a.id);
      if (b === undefined || b.state !== "draft" || b.by !== a.by ||
        Object.keys(b.cells).length === 0) return s;
      return set({ budgets: swap(p.budgets, a.id, (x) => ({ ...x,
        state: "waiting", submittedBy: a.by })) });
    }
    case "bud-takeback": {
      const b = mine(a.id);
      if (b === undefined || b.state !== "waiting" ||
        b.submittedBy !== a.by) return s;
      return set({ budgets: swap(p.budgets, a.id, (x) => ({ ...x,
        state: "draft", submittedBy: null })) });
    }
    case "bud-decide": {
      const b = mine(a.id);
      if (b === undefined || b.state !== "waiting" || !maySign(seat) ||
        a.by === b.by || a.by === b.submittedBy) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ budgets: swap(p.budgets, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "signed-off" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        decideReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "" })) });
    }
    case "bud-discard": {
      const b = mine(a.id);
      if (b === undefined || b.state !== "draft" || b.by !== a.by) return s;
      return set({ budgets: p.budgets.filter((x) => x.id !== a.id) });
    }
    case "bud-reason": return reasonAdd(s, a, w);
    case "bud-reason-decide": {
      const r = p.reasons.find((x) => x.id === a.id);
      if (r === undefined || r.state !== "waiting" || !maySign(seat) ||
        r.by === a.by) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ reasons: swap(p.reasons, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "given" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        declineReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "" })) });
    }
    case "bud-settings": {
      const v = settingsOk(a.settings);
      return v === null ? s : set({ settings: v });
    }
  }
}

function reasonAdd<S extends Host>(s: S, a: Extract<BudgetsAction,
  { type: "bud-reason" }>, w: ReturnType<typeof world>): S {
  const p = s.budgets;
  const seat = seatOfState(s);
  const text = clean(a.text, 300);
  const m = PERIOD.exec(a.period);
  const cc = clean(a.cc, 80);
  if (text.length < 3 || m === null || Number(m[1]) !== a.year ||
    cc === "" || !isBudgetAccount(a.account) ||
    inForce(w, a.year) === undefined ||
    (isPayAccount(a.account) && !mayViewPayCost(seat))) return s;
  const r: Reason = { id: `rsn-${p.next.reason}`, year: a.year, cc,
    account: a.account, period: a.period, text, by: a.by, on: a.on,
    state: p.settings.reasonSignOff ? "waiting" : "given",
    decidedBy: null, decidedOn: null, declineReason: "" };
  return { ...s, budgets: { ...p, reasons: [...p.reasons, r],
    next: { ...p.next, reason: p.next.reason + 1 } } };
}

export { BUDGETS_INITIAL, budgetOf };
export type { BudgetsSlice, BudgetsState };
