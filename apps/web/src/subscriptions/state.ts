import {
  addDays,
  addMonthsClamped,
  billPeriod,
  changeCharge,
  daysBetween,
  annualised,
  CYCLE_MONTHS,
  isValidIsoDate,
  share,
  periodStart,
  spreadRevenue,
} from "@payroll/engine";
import type { DemoState } from "../demo/state";
import type { GrantId } from "../nav/seats";
import type { LedgerEvent } from "../ledger/state";
import type { Seat } from "./access";
import { mayWork, seatOfState } from "./access";
import { invoiceOf } from "./ports";
import {
  docNo,
  type Bill,
  type ChangeKind,
  type Contract,
  type Cycle,
  type Party,
  type Plan,
  type PlanTax,
  type Rec,
  type SubsSlice,
  type SubsState,
} from "./model";
import { SUBS_INITIAL } from "./seed";
import { clean, reasonOk, whyNotContract, whyNotDated, whyNotPlan,
  whyNotStep } from "./rules";
import { nextPeriod, planOf, plansOf } from "./world";

export interface ContractInput {
  party: Party;
  planId: string;
  start: string;
  termMonths: number;
  note: string;
}

export interface PlanInput { name: string; nameAr: string; cycle: Cycle;
  price: number; termMonths: number; taxCode: PlanTax }

export type SubsAction =
  | { type: "subs-contract-add"; f: ContractInput; by: string; on: string }
  | { type: "subs-bill-run"; through: string; by: string; on: string }
  | { type: "subs-pause"; id: string; date: string; by: string; on: string }
  | { type: "subs-resume"; id: string; date: string; by: string;
    on: string }
  | { type: "subs-cancel"; id: string; date: string; reason: string;
    by: string; on: string }
  | { type: "subs-change"; id: string; toPlanId: string; date: string;
    by: string; on: string }
  | { type: "subs-renew"; id: string; termMonths: number; by: string;
    on: string }
  | { type: "subs-recognise"; through: string; by: string; on: string }
  | { type: "subs-recognise-undo"; run: string; by: string }
  | { type: "subs-plan-add"; f: PlanInput; by: string; on: string }
  | { type: "subs-invoice-link"; billId: string; invoiceId: string;
    partyId: string | null };

export const SUBS_TYPES = ["subs-contract-add", "subs-bill-run",
  "subs-pause", "subs-resume", "subs-cancel", "subs-change", "subs-renew",
  "subs-recognise", "subs-recognise-undo", "subs-plan-add",
  "subs-invoice-link"] as const;

/** What the reducer reads besides its own slice. */
export type Host = SubsSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

const MAX_PER_RUN = 60;

/** Bills a contract's due cycles, up to `through`; pure. */
function billContract(c: Contract, through: string, bill: number,
  by: string, on: string): { c: Contract; bills: Bill[]; used: number } {
  let cur = c;
  const out: Bill[] = [];
  let n = 0;
  while (cur.state === "active" && n < MAX_PER_RUN) {
    const p = nextPeriod(cur);
    if (p === null || daysBetween(p.from, through) < 0) break;
    const applied = Math.min(cur.credit, p.net);
    out.push({ id: docNo("BL", bill + out.length), contractId: cur.id,
      kind: "cycle", from: p.from, to: p.to, gross: p.net, applied,
      net: p.net - applied, invoiceId: null, opening: false, by, on });
    cur = { ...cur, k: cur.k + 1, credit: cur.credit - applied,
      cur: { from: p.from, to: p.to, price: cur.price } };
    n++;
  }
  return { c: cur, bills: out, used: out.length };
}

function addContract(p: SubsState, a: Extract<SubsAction,
  { type: "subs-contract-add" }>): SubsState {
  const plan = planOf(p, a.f.planId);
  if (plan === undefined || whyNotContract(p, plansOf(p), { name:
    a.f.party.name, planId: a.f.planId, start: a.f.start,
  termMonths: a.f.termMonths }) !== null) return p;
  const n = p.next.contract;
  const c: Contract = { id: `sub-${n}`, ref: docNo("SUB", n),
    party: { id: a.f.party.id, name: clean(a.f.party.name, 200) },
    planId: plan.id, planName: plan.name, planNameAr: plan.nameAr,
    taxCode: plan.taxCode, templateId: plan.templateId, cycle: plan.cycle,
    price: plan.price, start: a.f.start, anchor: a.f.start, k: 0,
    endDate: addMonthsClamped(a.f.start, a.f.termMonths),
    termMonths: a.f.termMonths, cur: null, credit: 0, state: "active",
    pauses: [], changes: [], renewals: 0, cancel: null,
    note: clean(a.f.note, 300), opening: false, by: a.by, on: a.on };
  return { ...p, contracts: [...p.contracts, c],
    next: { ...p.next, contract: n + 1 } };
}

function billRun(p: SubsState, a: Extract<SubsAction,
  { type: "subs-bill-run" }>): SubsState {
  let bill = p.next.bill;
  const newBills: Bill[] = [];
  const contracts = p.contracts.map((c) => {
    const r = billContract(c, a.through, bill, a.by, a.on);
    bill += r.used;
    newBills.push(...r.bills);
    return r.c;
  });
  if (newBills.length === 0) return p;
  return { ...p, contracts, bills: [...p.bills, ...newBills],
    next: { ...p.next, bill } };
}

const patch = (p: SubsState, id: string, f: (c: Contract) => Contract)
  : SubsState => ({ ...p, contracts: p.contracts.map((c) =>
  c.id === id ? f(c) : c) });

function resume(c: Contract, date: string): Contract {
  const open = c.pauses.at(-1);
  if (open === undefined || open.to !== null) return c;
  // The pause is a gap in service: the next cycle and the end of the term
  // both move by its length, so days paid and not used are kept, and days
  // served and not billed are still billed.
  const shift = Math.max(0, daysBetween(open.from, date));
  const orig = periodStart(c.anchor, c.cycle, c.k);
  // Paid days still ahead at the pause stay a billed remnant, so a plan
  // change right after resuming is still pro rated on them.
  const left = daysBetween(open.from, orig);
  const cur = left > 0 && c.cur !== null ? { from: date,
    to: addDays(date, left), price: c.cur.price } : null;
  return { ...c, state: "active", cur, k: 0,
    anchor: addDays(orig, shift), endDate: addDays(c.endDate, shift),
    pauses: [...c.pauses.slice(0, -1), { ...open, to: date }] };
}

function change(p: SubsState, a: Extract<SubsAction,
  { type: "subs-change" }>): SubsState {
  const c = p.contracts.find((x) => x.id === a.id);
  const to = planOf(p, a.toPlanId);
  if (c === undefined || to === undefined || to.id === c.planId ||
    whyNotStep(c, "change", a.date) !== null) return p;
  const inside = c.cur !== null && daysBetween(c.cur.from, a.date) >= 0 &&
    daysBetween(a.date, c.cur.to) > 0;
  const scaled = share(to.price, CYCLE_MONTHS[c.cycle],
    CYCLE_MONTHS[to.cycle]);
  const cc = inside ? changeCharge({ oldPrice: c.cur!.price,
    newPrice: scaled, from: c.cur!.from, to: c.cur!.to, on: a.date })
    : null;
  const oldA = annualised(c.price, c.cycle);
  const newA = annualised(to.price, to.cycle);
  const kind: ChangeKind = newA > oldA ? "upgrade" : newA < oldA
    ? "downgrade" : "switch";
  const diff = cc === null ? 0 : cc.difference;
  const billNo = p.next.bill;
  const bill: Bill | null = cc !== null && diff > 0 ? { id: docNo("BL",
    billNo), contractId: c.id, kind: "change", from: a.date,
    to: c.cur!.to, gross: diff, applied: 0, net: diff, invoiceId: null,
    opening: false, by: a.by, on: a.on } : null;
  const ch = { id: docNo("CH", p.next.change), on: a.date, kind,
    fromPlanId: c.planId, toPlanId: to.id, fromPrice: c.price,
    toPrice: to.price, unusedDays: cc?.unusedDays ?? 0,
    totalDays: cc?.totalDays ?? 0, credit: cc?.credit ?? 0,
    charge: cc?.charge ?? 0, billId: bill?.id ?? null,
    carried: diff < 0 ? -diff : 0, by: a.by };
  const nextStart = periodStart(c.anchor, c.cycle, c.k);
  const reanchor = to.cycle !== c.cycle;
  const moved = patch(p, c.id, (x) => ({ ...x, planId: to.id,
    planName: to.name, planNameAr: to.nameAr, taxCode: to.taxCode,
    templateId: to.templateId, cycle: to.cycle, price: to.price,
    anchor: reanchor ? (daysBetween(nextStart, a.date) > 0 ? a.date
      : nextStart) : x.anchor, k: reanchor ? 0 : x.k,
    credit: x.credit + ch.carried,
    cur: x.cur === null ? null : { ...x.cur, price: scaled },
    changes: [...x.changes, ch] }));
  return { ...moved, bills: bill === null ? moved.bills
    : [...moved.bills, bill], next: { ...moved.next,
    change: p.next.change + 1, bill: bill === null ? billNo : billNo + 1 } };
}

/** The bills Sales has issued and not voided: the ones revenue spreads. */
const factOf = (s: Host, id: string | null) =>
  invoiceOf(s as unknown as DemoState, id);

export const eligible = (s: Host, b: Bill): boolean => {
  if (b.opening || b.invoiceId === null || b.net <= 0) return false;
  const f = factOf(s, b.invoiceId);
  return f !== null && f.issued && !f.voided && f.net === b.net;
};

/** The recognition rows a run through `through` would add. */
export function dueRecs(s: Host, through: string, run: string, by: string)
  : Rec[] {
  const have = new Set(s.subs.recs.map((r) => r.id));
  const out: Rec[] = [];
  for (const b of s.subs.bills) {
    if (!eligible(s, b)) continue;
    const f = factOf(s, b.invoiceId)!;
    for (const x of spreadRevenue(b.net, b.from, b.to)) {
      const id = `${b.id}:${x.month}`;
      if (have.has(id) || x.amount <= 0) continue;
      if (daysBetween(x.date, through) < 0) continue;
      const date = daysBetween(f.date, x.date) < 0 ? f.date : x.date;
      out.push({ id, billId: b.id, month: x.month, date, amount: x.amount,
        run, by });
    }
  }
  return out;
}

function recognise<S extends Host>(s: S, a: Extract<SubsAction,
  { type: "subs-recognise" }>): SubsState {
  const p = s.subs;
  const run = docNo("RR", p.next.run);
  const recs = dueRecs(s, a.through, run, a.by).filter((r) =>
    whyNotDated(s.ledgerLog, r.date) === null);
  if (recs.length === 0) return p;
  return { ...p, recs: [...p.recs, ...recs],
    runs: [...p.runs, { id: run, through: a.through, count: recs.length,
      by: a.by, on: a.on }], next: { ...p.next, run: p.next.run + 1 } };
}

/** The one reducer: a refused step returns the state unchanged. */
export function reduceSubs<S extends Host>(s: S, a: SubsAction): S {
  const p = s.subs;
  let n: SubsState = p;
  const dates = [("through" in a ? a.through : "date" in a ? a.date : "")];
  if (dates.some((d) => d !== "" && !isValidIsoDate(d))) return s;
  if (a.type === "subs-invoice-link") {
    if (!p.bills.some((b) => b.id === a.billId && b.invoiceId === null)) {
      return s;
    }
    n = { ...p, bills: p.bills.map((b) => b.id === a.billId &&
      b.invoiceId === null ? { ...b, invoiceId: a.invoiceId } : b),
    contracts: a.partyId === null ? p.contracts : p.contracts.map((c) => {
      const owns = p.bills.some((b) => b.id === a.billId &&
        b.contractId === c.id);
      return owns && c.party.id === null ? { ...c,
        party: { ...c.party, id: a.partyId } } : c;
    }) };
    return n === p ? s : { ...s, subs: n };
  }
  if (!mayWork(seatOfState(s))) return s;
  switch (a.type) {
    case "subs-contract-add": n = addContract(p, a); break;
    case "subs-bill-run": n = billRun(p, a); break;
    case "subs-pause": {
      const c = p.contracts.find((x) => x.id === a.id);
      if (c === undefined || whyNotStep(c, "pause", a.date) !== null) break;
      n = patch(p, a.id, (x) => ({ ...x, state: "paused",
        pauses: [...x.pauses, { from: a.date, to: null, by: a.by }] }));
      break;
    }
    case "subs-resume": {
      const c = p.contracts.find((x) => x.id === a.id);
      const open = c?.pauses.at(-1);
      if (c === undefined || open === undefined ||
        whyNotStep(c, "resume", a.date) !== null ||
        daysBetween(open.from, a.date) < 0) break;
      n = patch(p, a.id, (x) => resume(x, a.date));
      break;
    }
    case "subs-cancel": {
      const c = p.contracts.find((x) => x.id === a.id);
      if (c === undefined || !reasonOk(a.reason) ||
        whyNotStep(c, "cancel", a.date) !== null) break;
      n = patch(p, a.id, (x) => ({ ...x, state: "cancelled",
        cancel: { date: a.date, reason: clean(a.reason, 300),
          by: a.by } }));
      break;
    }
    case "subs-change": n = change(p, a); break;
    case "subs-renew": {
      const c = p.contracts.find((x) => x.id === a.id);
      if (c === undefined || whyNotStep(c, "renew", a.on) !== null ||
        !Number.isSafeInteger(a.termMonths) || a.termMonths < 1 ||
        a.termMonths > 120) break;
      n = patch(p, a.id, (x) => ({ ...x, renewals: x.renewals + 1,
        termMonths: x.termMonths + a.termMonths,
        endDate: addMonthsClamped(x.endDate, a.termMonths) }));
      break;
    }
    case "subs-recognise": n = recognise(s, a); break;
    case "subs-recognise-undo": {
      const last = p.runs.at(-1);
      if (last === undefined || last.id !== a.run) break;
      const mine = p.recs.filter((r) => r.run === a.run);
      if (mine.some((r) => whyNotDated(s.ledgerLog, r.date) !== null)) {
        break;
      }
      n = { ...p, recs: p.recs.filter((r) => r.run !== a.run),
        runs: p.runs.slice(0, -1) };
      break;
    }
    case "subs-plan-add": {
      if (whyNotPlan({ ...a.f }) !== null) break;
      const plan: Plan = { id: `plan-${p.next.plan}`,
        name: clean(a.f.name, 120), nameAr: clean(a.f.nameAr, 120),
        cycle: a.f.cycle, price: a.f.price, termMonths: a.f.termMonths,
        taxCode: a.f.taxCode, templateId: "custom" };
      n = { ...p, plans: [...p.plans, plan],
        next: { ...p.next, plan: p.next.plan + 1 } };
      break;
    }
  }
  return n === p ? s : { ...s, subs: n };
}

export { SUBS_INITIAL };
export type { SubsSlice, SubsState };
