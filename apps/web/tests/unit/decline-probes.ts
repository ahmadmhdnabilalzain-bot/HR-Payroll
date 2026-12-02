import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { sampleIban } from "../../src/demo/data/governance";
import type { PayAcct } from "../../src/payables/model";
import { splitEvenly } from "../../src/budgets/calc";
import { DEFAULT_SETTINGS } from "../../src/budgets/model";
import { buildDemoData } from "../../src/demo/data/adapter";
import { personFor } from "../../src/demo/time-off";
import { COMPOFF_INITIAL } from "../../src/compoff/state";
import type { PartRequest } from "../../src/partleave/state";

const LEAVE_HR = personFor(buildDemoData(), "hr");
const LEAVE_EMP = personFor(buildDemoData(), "employee");
const LEAVE_ON = "2026-10-27T10:00:00+04:00";

/** A part-day request raised by an employee and waiting for a manager. */
const RAISED_PART: PartRequest = { id: "PL-0001", employeeId: "emp-010",
  date: "2026-12-14", kind: "half-am", from: null, to: null,
  leaveType: "annual", reason: "Dentist", minutes: 240, standard: 480,
  status: "raised", raised: { by: "emp-010", on: "2026-12-01" },
  signedOff: null, booked: null, declined: null, withdrawn: null };

/** A comp-off request waiting for its approver to sign it off or decline. */
const WAITING_COMP_OFF = { id: "CO-0001", employeeId: "emp-010",
  date: "2026-12-14", halves: 2, reason: "Month end", by: "emp-010",
  on: "2026-12-01", approverId: "emp-011", decision: null,
  withdrawn: null };

/**
 * One probe per decline action type (decline-rule.test.ts walks them).
 * A probe builds a state with one pending item the decline acts on, and
 * the decline for it with the reason given. The rule under test: a
 * decline with no valid reason changes nothing; with a valid reason it
 * is recorded. A module adds its probe here with its own test helpers.
 *
 * The key is the action's `type`. A new decline action type that has no
 * probe fails decline-rule.test.ts, so a new decline cannot skip the rule.
 */
export interface DeclineProbe {
  /** A state holding one pending item for the decline to act on. */
  start(): DemoState;
  /** The decline action for that item, given this reason. */
  decline(reason: string): Action;
}

/** The state after these actions, from a seat that may sign (HR). */
function after(...as: Action[]): DemoState {
  return as.reduce((s, a) => reduce(s, a), { ...INITIAL, role: "hr" });
}

const PAY_MAKER = "emp-028";
const PAY_CHECKER = "emp-001";
const PAY_DAY = "2026-10-27";
const PAY_BANK: PayAcct = { iban: sampleIban(7),
  bankName: "Sample Commercial A" };

/** A supplier with a payment account signed off, and one bill sent. */
const paySupplierBill = (): Action[] => [
  { type: "pay-supplier-add", fields: { name: "Test Supplies LLC",
    nameAr: "", trn: "100111222333444", address: "Abu Dhabi" },
  by: PAY_MAKER, on: PAY_DAY, acct: { acct: PAY_BANK,
    reason: "Account letter" } },
  { type: "pay-acct-decide", id: "chg-1", verdict: "sign-off",
    by: PAY_CHECKER, on: PAY_DAY },
  { type: "pay-bill-save", bill: { id: "", supplierId: "sup-1",
    number: "INV-1", issueDate: "2026-10-20", dueDate: "2026-11-20",
    lines: [{ description: "Licences", net: 100_000, vat: 5_000,
      account: "6120", taxCode: "SR" }], printedTotal: null,
    source: "hand", fromDraft: null, fileHash: null }, by: PAY_MAKER,
  on: PAY_DAY },
  { type: "pay-bill-submit", id: "bill-1", by: PAY_MAKER, dupReason: "" },
];

export const DECLINE_PROBES: Readonly<Record<string, DeclineProbe>> = {
  // The generic decision (an approval, a claim or a request in any
  // module that goes through `decided`).
  decide: {
    start: () => ({ ...INITIAL, role: "manager" }),
    decline: (reason) => ({ type: "decide", id: "ap-002", verdict: "decline",
      reason }),
  },
  // Money out: payment accounts, bills and payment batches (payables).
  "pay-acct-decide": {
    start: () => after(...paySupplierBill().slice(0, 1)),
    decline: (reason) => ({ type: "pay-acct-decide", id: "chg-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  "pay-bill-decide": {
    start: () => after(...paySupplierBill()),
    decline: (reason) => ({ type: "pay-bill-decide", id: "bill-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  "pay-batch-decide": {
    start: () => after(...paySupplierBill(), { type: "pay-bill-decide",
      id: "bill-1", verdict: "sign-off", by: PAY_CHECKER, on: PAY_DAY },
    { type: "pay-batch-create", billIds: ["bill-1"], by: PAY_MAKER,
      on: PAY_DAY }),
    decline: (reason) => ({ type: "pay-batch-decide", id: "batch-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  // Buying: requisitions and purchase orders (purchase).
  "pur-req-decide": {
    start: () => ({ ...after(
      { type: "pur-req-save", by: PAY_MAKER, on: PAY_DAY, req: {
        id: "", title: "Laptops for new joiners", costCentre: "CC-110",
        neededBy: "2026-12-20", note: "", lines: [{ description: "Laptops",
          qtyMilli: 2000, estUnitFils: 100_000, account: "6110",
          itemId: null }] } },
      { type: "pur-req-submit", id: "req-1", by: PAY_MAKER, on: PAY_DAY }),
    role: "manager" }),
    decline: (reason) => ({ type: "pur-req-decide", id: "req-1",
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  "pur-po-decide": {
    start: () => ({ ...after(
      { type: "pur-po-save", by: PAY_MAKER, on: PAY_DAY, order: {
        id: "", supplierId: "sup-s1", costCentre: "CC-110", reqId: null,
        rfqId: null, lines: [{ id: "", description: "Laptops",
          qtyMilli: 2000, unitFils: 100_000, taxCode: "SR", account: "6110",
          itemId: null }], terms: { payDays: 30,
          deliveryDate: "2026-12-20", deliverTo: "Head office",
          notes: "" } } },
      { type: "pur-po-submit", id: "po-1", by: PAY_MAKER, on: PAY_DAY }),
    role: "manager" }),
    decline: (reason) => ({ type: "pur-po-decide", id: "po-1",
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  // Rota: a swap a person asked for (`sw-new-1`), declined by the manager
  // it is asked of (ops Schedules).
  "swap-decide": {
    start: () => after({ type: "swap-ask", draft: { kind: "swap",
      fromId: "emp-017", toId: "emp-019", date: "2026-10-28",
      deciderId: "emp-016", reason: "Family visit.", on: "2026-10-27" } }),
    decline: (reason) => ({ type: "swap-decide", id: "sw-new-1",
      verdict: { verdict: "decline", by: "emp-016", on: "2026-10-27",
        reason } }),
  },
  // Short days: HR's "not justified" answer to what a person wrote.
  "hrf-short-decide": {
    start: () => after({ type: "hrf-short-reason", employeeId: "emp-017",
      date: "2026-10-27", reason: "Bus broke down", fileName: null,
      on: "2026-10-27" }),
    decline: (reason) => ({ type: "hrf-short-decide", employeeId: "emp-017",
      date: "2026-10-27", status: "not-justified", reason, by: "emp-001",
      on: "2026-10-27", role: "hr" }),
  },
  // Devices: a punch no person is matched to, declined (devices Match).
  "dev-decline": {
    start: () => after({ type: "dev-import", source: "Probe", duplicates: 0,
      punches: [{ deviceCode: "NG-HQ-01", badge: "0029",
        at: "2026-10-27T07:45:00", direction: "in" }] }),
    decline: (reason) => ({ type: "dev-decline", id: "dp-1-1", reason }),
  },
  // Budgets: a budget plan, and a reason for a variance.
  "bud-decide": {
    start: () => ({ ...after(
      { type: "bud-new", year: 2027, by: PAY_MAKER, on: PAY_DAY },
      { type: "bud-cc-save", id: "bud-1", cc: "Finance", by: PAY_MAKER,
        rows: [{ account: "6120", months: [...splitEvenly(1_200_000)] }] },
      { type: "bud-submit", id: "bud-1", by: PAY_MAKER })), role: "gm" }),
    decline: (reason) => ({ type: "bud-decide", id: "bud-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  "bud-reason-decide": {
    start: () => after({ type: "bud-settings", by: PAY_MAKER,
      settings: { ...DEFAULT_SETTINGS, reasonSignOff: true } },
    { type: "bud-reason", year: 2026, cc: "Finance", account: "6120",
      period: "2026-10", text: "Licence renewal", by: PAY_MAKER,
      on: PAY_DAY }),
    decline: (reason) => ({ type: "bud-reason-decide", id: "rsn-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  // Time: overtime claims and crew requests, declined by HR (time).
  "time-decide": {
    start: () => ({ ...INITIAL, role: "hr" }),
    decline: (reason) => ({ type: "time-decide", id: "ot-7",
      verdict: "decline", by: LEAVE_HR, reason }),
  },
  // Part-day leave: a raised request, declined by a manager (partleave).
  "pl-decline": {
    start: () => ({ ...INITIAL, role: "manager", partRequests: [RAISED_PART] }),
    decline: (reason) => ({ type: "pl-decline", id: "PL-0001",
      by: LEAVE_HR, on: LEAVE_ON, reason }),
  },
  // Leave salary advance: sent by the employee, declined by HR (leaveadv).
  "la-decline": {
    start: () => after({ type: "la-send", input: { employeeId: LEAVE_EMP,
      from: "2026-12-20", to: "2027-01-05", amount: 500_000, months: 2,
      reason: "Family trip" }, basic: 1_000_000, openLoan: false,
      nextRun: "2026-11", by: LEAVE_EMP, on: LEAVE_ON } as Action),
    decline: (reason) => ({ type: "la-decline", id: "LA-0001",
      by: LEAVE_HR, on: LEAVE_ON, reason }),
  },
  // Comp-off: a waiting request, declined by HR (compoff).
  "co-decline": {
    start: () => ({ ...INITIAL, role: "hr", compOff: {
      ...COMPOFF_INITIAL.compOff, requests: [WAITING_COMP_OFF] } }),
    decline: (reason) => ({ type: "co-decline", id: "CO-0001",
      by: LEAVE_HR, on: LEAVE_ON, reason }),
  },
};

