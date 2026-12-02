import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { runApprovalId } from "../../src/demo/derive";
import { AGENT_MONTH } from "../../src/commissions/source";
import { buildVariableSource } from "../../src/pay/variable/source";
import { financeHolder } from "../../src/payrun/flow/view";
import { sampleIban } from "../../src/demo/data/governance";
import type { PayAcct } from "../../src/payables/model";
import { splitEvenly } from "../../src/budgets/calc";
import { claimId } from "../../src/airticket/state";
import { addDays, mondayOf } from "../../src/tempstaff/dates";
import { siteOfSeat } from "../../src/tempstaff/model";
import { vatView } from "../../src/taxreturns/vat";
import { DEFAULT_SETTINGS } from "../../src/budgets/model";
import { buildDemoData } from "../../src/demo/data/adapter";
import { personFor } from "../../src/demo/time-off";
import type { Draft } from "../../src/docread/docread-state";
import { COMPOFF_INITIAL } from "../../src/compoff/state";
import type { PartRequest } from "../../src/partleave/state";
import {
  bulkRunWaiting,
  contractSent,
  GM as WALK_GM,
  HR as WALK_HR,
  payPropWaiting,
  proQuoted,
  proSignedByHr,
  PROBE_DAY,
  residencyPending,
  sickStatement,
  suspensionOpen,
  verifyReady,
  warnDraft,
} from "./decline-probe-setup";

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
  return as.reduce<DemoState>((s, a) => reduce(s, a),
    { ...INITIAL, role: "hr" });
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


// Pay-side probe setup (walkfix 14): one demo source and the people the
// pay declines are made by. Read-only; each probe builds its own state.
const PAYDEC_D = buildDemoSource().at({});
const PAYDEC_KNOWN = PAYDEC_D.employees().map((e) => e.id);
const PAYDEC_P1 = PAYDEC_KNOWN[0]!;
const PAYDEC_EMP = personFor(PAYDEC_D, "employee");
const PAYDEC_HR = personFor(PAYDEC_D, "hr");
const PAYDEC_GM = personFor(PAYDEC_D, "gm");
const PAYDEC_FIN = financeHolder(PAYDEC_D);
const PAYDEC_RUN = runApprovalId(PAYDEC_D)!;
const PAYDEC_ON = "2026-10-27T10:05:00+04:00";
const PAYDEC_STAMP = { by: PAYDEC_HR, role: "hr" as const, on: "2026-10-27" };
const PAYDEC_AS_HR: DemoState = { ...INITIAL, role: "hr", meId: null,
  seatGrants: [] };
const PAYDEC_FINE_ID = "fine-1";

const TAX_DATA = buildDemoData();
const TAX_DAY = TAX_DATA.payCalendar().asOf;
/** A tax-return action, as the taxreturns module takes it. */
const taxAct = (by: string, a: object): Action =>
  ({ ...a, asOf: TAX_DAY, by, on: `${TAX_DAY}T10:00:00+04:00` }) as Action;

const AT_DATA = buildDemoSource().at({});
const AT_DAY = AT_DATA.people.asOf;
const AT_TERMS = { everyMonths: 12, cabin: "economy" as const,
  route: "Dubai - Manila", allowance: 360000, self: true, spouse: true,
  children: 1, forfeitAfterMonths: null, cashInLieu: false };

const TMP_DATA = buildDemoSource().at({});
const TMP_DAY = TMP_DATA.people.asOf;
const TMP_HR = TMP_DATA.people.personas().hrId;

/** The ids the last probe start made: a probe's decline acts on them. */
const made = { req: "", po: "", quote: "" };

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
    start: () => {
      const saved = after({ type: "pur-req-save", by: PAY_MAKER,
        on: PAY_DAY, req: { id: "", title: "Laptops for new joiners",
          costCentre: "CC-110", neededBy: "2026-12-20", note: "",
          lines: [{ description: "Laptops", qtyMilli: 2000,
            estUnitFils: 100_000, account: "6110", itemId: null }] } });
      made.req = saved.purchase.requisitions.at(-1)?.id ?? "";
      const s = reduce(saved, { type: "pur-req-submit", id: made.req,
        by: PAY_MAKER, on: PAY_DAY });
      return { ...s, role: "manager" };
    },
    decline: (reason) => ({ type: "pur-req-decide", id: made.req,
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  "pur-po-decide": {
    start: () => {
      const saved = after({ type: "pur-po-save", by: PAY_MAKER,
        on: PAY_DAY, order: { id: "", supplierId: "sup-s1",
          costCentre: "CC-110", reqId: null, rfqId: null,
          lines: [{ id: "", description: "Laptops", qtyMilli: 2000,
            unitFils: 100_000, taxCode: "SR", account: "6110",
            itemId: null }], terms: { payDays: 30,
            deliveryDate: "2026-12-20", deliverTo: "Head office",
            notes: "" } } });
      made.po = saved.purchase.orders.at(-1)?.id ?? "";
      const s = reduce(saved, { type: "pur-po-submit", id: made.po,
        by: PAY_MAKER, on: PAY_DAY });
      return { ...s, role: "manager" };
    },
    decline: (reason) => ({ type: "pur-po-decide", id: made.po,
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
      { type: "bud-submit", id: "bud-1", by: PAY_MAKER }), role: "gm" }),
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
  // Pay side (walkfix 14). Each start() is one pending item; each
  // decline is the action the screen dispatches, with the reason given.
  "bonus-decide": {
    start: () => {
      const v = buildVariableSource();
      const created = reduce(INITIAL, { type: "bonus-new", draft: {
        planId: v.bonus.id, label: v.bonus.label, scope: "all",
        ids: v.bonus.rows.map((r) => r.employeeId), created: PAYDEC_STAMP,
        totals: { count: v.bonus.rows.length,
          gross: v.totalsOf(v.bonus.rows.map((r) => r.employeeId)).gross,
          net: v.totalsOf(v.bonus.rows.map((r) => r.employeeId)).net } } });
      return reduce(created, { type: "bonus-send", id: "bonus-run-1",
        stamp: PAYDEC_STAMP });
    },
    decline: (reason) => ({ type: "bonus-decide", id: "bonus-run-1",
      decision: { ...PAYDEC_STAMP, role: "gm", verdict: "declined", reason } }),
  },
  "commission-decide": {
    start: () => {
      const v = buildVariableSource();
      return reduce(INITIAL, { type: "commission-prepare",
        month: v.commission.month, prepared: PAYDEC_STAMP,
        totals: { count: v.commissionTotals.count,
          commission: v.commissionTotals.commission,
          net: v.commissionTotals.net } });
    },
    decline: (reason) => ({ type: "commission-decide",
      month: buildVariableSource().commission.month,
      decision: { ...PAYDEC_STAMP, role: "gm", verdict: "declined", reason } }),
  },
  "agentcom-decide": {
    start: () => reduce(INITIAL, { type: "agentcom-prepare",
      month: AGENT_MONTH, prepared: PAYDEC_STAMP }),
    decline: (reason) => ({ type: "agentcom-decide", month: AGENT_MONTH,
      decision: { ...PAYDEC_STAMP, role: "gm", verdict: "declined", reason } }),
  },
  // "recover" declines the company paying the fine; "bank" is the approve
  // and takes no reason.
  "fine-decide": {
    start: () => INITIAL,
    decline: (reason) => ({ type: "fine-decide", id: PAYDEC_FINE_ID,
      decision: { choice: "recover", reason, by: PAYDEC_HR, on: PAYDEC_ON } }),
  },
  "pc-decline": {
    start: () => {
      const s = reduce(PAYDEC_AS_HR, { type: "pc-create", run: PAYDEC_RUN,
        chain: "hr-finance-gm", by: PAYDEC_HR, on: PAYDEC_ON,
        reason: "Overtime at the wrong rate",
        lines: [{ employee: PAYDEC_P1, kind: "overtime", dir: "owed-to-person",
          fils: 12000, onFile: false, note: "" }], signedOff: true,
        fileOut: false, known: PAYDEC_KNOWN });
      return { ...s, role: "gm", meId: null, seatGrants: [] };
    },
    decline: (reason) => ({ type: "pc-decline", id: "pcorr-1", by: PAYDEC_GM,
      on: PAYDEC_ON, reason }),
  },
  "op-decline": {
    start: () => {
      const input = { type: "bonus", payee: PAYDEC_P1,
        amount: 1_500_000, note: "Q3 delivery bonus", runMonth: null,
        line: null, rect: null };
      const saved = reduce(PAYDEC_AS_HR, { type: "op-save", id: "",
        by: PAYDEC_HR, on: PAYDEC_ON, input } as Action);
      const sent = reduce(saved, { type: "op-send", id: "OP-0001",
        by: PAYDEC_HR, on: PAYDEC_ON });
      return { ...sent, role: "employee", meId: PAYDEC_FIN,
        seatGrants: ["finance_officer"] };
    },
    decline: (reason) => ({ type: "op-decline", id: "OP-0001", by: PAYDEC_FIN,
      on: PAYDEC_ON, reason }),
  },
  "lr-decline": {
    start: () => {
      const sent = reduce({ ...INITIAL, role: "employee", meId: null,
        seatGrants: [] }, { type: "lr-send", input: { employeeId: PAYDEC_EMP,
          amount: 1_000_000, months: 4, reason: "Car repair" },
        accrued: 4_000_000, openLoan: false, nextRun: "2026-11",
        by: PAYDEC_EMP, on: PAYDEC_ON });
      return { ...sent, role: "hr", meId: null, seatGrants: [] };
    },
    decline: (reason) => ({ type: "lr-decline", id: "LR-0001", by: PAYDEC_HR,
      on: PAYDEC_ON, reason }),
  },
  // Walk fix 14: the one-click declines that now give a reason.
  "pro-decide": {
    start: proQuoted,
    decline: (reason) => ({ type: "pro-decide", decision: { quoteId:
      proQuoted().proQuotes[0]!.id, outcome: "declined", by: WALK_HR,
      role: "hr", on: PROBE_DAY, reason } }),
  },
  "pro-fin-decide": {
    start: proSignedByHr,
    decline: (reason) => ({ type: "pro-fin-decide", decision: { quoteId:
      proSignedByHr().proQuotes[0]!.id, outcome: "declined", by: WALK_GM,
      role: "gm", on: PROBE_DAY, reason } }),
  },
  "payprop-decide": {
    start: () => payPropWaiting().s,
    decline: (reason) => ({ type: "payprop-decide", key: payPropWaiting()
      .key, verdict: "declined", reason, stamp: { by: WALK_GM, role: "gm",
      on: PROBE_DAY } }),
  },
  "verify-decide": {
    start: () => verifyReady().s,
    decline: (reason) => ({ type: "verify-decide", caseId: verifyReady().id,
      verdict: "held", reason, st: { by: WALK_HR, role: "hr",
      on: PROBE_DAY } }),
  },
  "res-decline": {
    start: residencyPending,
    decline: (reason) => ({ type: "res-decline", by: WALK_GM,
      on: PROBE_DAY, reason }),
  },
  "warn-decline": {
    start: () => warnDraft().s,
    decline: (reason) => ({ type: "warn-decline", draft: warnDraft().draft,
      reason }),
  },
  "warn-sick-decide": {
    start: () => sickStatement().s,
    decline: (reason) => ({ type: "warn-sick-decide", id: sickStatement()
      .id, unpaid: false, days: [], note: reason, on: PROBE_DAY,
      by: WALK_HR }),
  },
  "susp-decline": {
    start: suspensionOpen,
    decline: (reason) => ({ type: "susp-decline", id: "susp-1", reason,
      on: PROBE_DAY, by: WALK_GM }),
  },
  "con-decline": {
    start: contractSent,
    decline: (reason) => ({ type: "con-decline", id: "con-11", reason,
      by: WALK_HR, on: PROBE_DAY }),
  },
  "bx-run-decline": {
    start: bulkRunWaiting,
    decline: (reason) => ({ type: "bx-run-decline", id: "RS-0001",
      by: WALK_GM, on: PROBE_DAY, reason }),
  },
  // Selling: quotes and sales invoices (sales).
  "sal-quote-decide": {
    start: () => after({ type: "sal-quote-save", by: PAY_MAKER,
      on: PAY_DAY, doc: { id: "", customerId: "cust-s1", date: PAY_DAY,
        lines: [{ description: "Work", qty: 2, unitPrice: 100_000,
          taxCode: "SR" }] } },
    { type: "sal-quote-send", id: "quote-1", by: PAY_MAKER, on: PAY_DAY }),
    decline: (reason) => ({ type: "sal-quote-decide", id: "quote-1",
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  "sal-inv-decide": {
    start: () => ({ ...after({ type: "sal-inv-save", by: PAY_MAKER,
      on: PAY_DAY, doc: { id: "", customerId: "cust-s1", date: PAY_DAY,
        lines: [{ description: "Work", qty: 2, unitPrice: 100_000,
          taxCode: "SR" }] } },
    { type: "sal-inv-submit", id: "inv-1", by: PAY_MAKER, dupReason: "" }),
    role: "gm" }),
    decline: (reason) => ({ type: "sal-inv-decide", id: "inv-1",
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  // Customers: a quotation signed off by a sales manager (crm).
  "crm-quote-decide": {
    start: () => {
      const s = after({ type: "crm-opp-save", by: PAY_MAKER, on: PAY_DAY,
        opp: { id: "", name: "Cafe cards", companyId: null, contactId: null,
          offerType: "card", value: 500_000, closeBy: "2026-12-01",
          values: {}, note: "", termMonths: null } },
      { type: "crm-quote-save", by: PAY_MAKER, on: PAY_DAY, quote: { id: "",
        oppId: "opp-0001", validUntil: "", note: "", lines: [{
          offerType: "card", description: "Card set-up", qtyMilli: 1000,
          unit: 60_000_000, discountBp: 0 }] } });
      const id = s.crm.quotes.at(-1)?.id ?? "";
      made.quote = id;
      const sent = reduce(s, { type: "crm-quote-submit", id, by: PAY_MAKER,
        on: PAY_DAY });
      return { ...sent, role: "gm", seatGrants: [] };
    },
    decline: (reason) => ({ type: "crm-quote-decide", id: made.quote,
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  // The till: a discount a manager is asked to sign off (pos).
  "pos-signoff-decide": {
    start: () => ({ ...after({ type: "pos-signoff-ask", kind: "sale",
      pct: 20, subject: "Sale 0001", by: PAY_MAKER, on: PAY_DAY }),
    role: "gm" }),
    decline: (reason) => ({ type: "pos-signoff-decide", id: "so-1",
      verdict: "decline", reason, by: PAY_CHECKER, on: PAY_DAY }),
  },
  // Walk fix 14 (people, hiring, requests, HR): the declines that now
  // give a reason. Each start() is one pending item; each decline is the
  // action the screen dispatches, with the reason given.
  // The hiring budget change the General manager declines (seeded
  // pending change bask-001).
  "budget-decide": {
    start: () => ({ ...INITIAL, role: "gm" }),
    decline: (reason) => ({ type: "budget-decide", decision: {
      askId: "bask-001", verdict: "declined", note: reason, by: "emp-001",
      role: "gm", on: "2026-10-27" } }),
  },
  // A part-time terms change HR proposed, which the General manager
  // declines.
  "pt-terms-decline": {
    start: () => reduce(INITIAL, { type: "pt-terms-propose",
      employeeId: "emp-002", effectiveOn: "2026-12-01", terms: {
        probationMonths: 3, contractNoticeDays: 60, probationEndDate: null,
        normalHoursPerDay: 9, shiftWorker: true },
      reason: "Shift pattern agreed", by: "emp-hr", on: "2026-10-27" }),
    decline: (reason) => ({ type: "pt-terms-decline", id: "ptc-1",
      by: "emp-001", on: "2026-10-27", role: "gm", reason }),
  },
  // A draft read from a document, which the General manager declines.
  "docread-decide": {
    start: () => ({ ...INITIAL, role: "gm", drafts: [{ id: "dd-1",
      readingId: "r-1", target: "payable", subject: null, values: {},
      lines: [], state: "draft", by: "emp-1", role: "hr",
      on: "2026-10-27", decidedBy: null, decidedOn: null, reason: "",
      ref: null } satisfies Draft] }),
    decline: (reason) => ({ type: "docread-decide", draftId: "dd-1",
      verdict: "decline", by: "emp-2", on: "2026-10-27", reason }),
  },
  // A data subject request the privacy office declines.
  "dsr-decide": {
    start: () => ({ ...INITIAL, role: "hr" }),
    decline: (reason) => ({ type: "dsr-decide", id: "dsr-1", decision: {
      outcome: "declined", who: "HR", role: "hr", on: "2026-10-27",
      reason } }),
  },
  // A request declined on the requests screens (travel, profile, access
  // and help desk), recorded with its reason as the step's note.
  "req-decline": {
    start: () => ({ ...INITIAL, role: "hr" }),
    decline: (reason) => ({ type: "req-decline", id: "tv-001", step: {
      status: "declined", by: "emp-hr", role: "hr", on: "2026-10-27",
      note: reason } }),
  },
  // A staff paper request declined by HR.
  "paper-decline": {
    start: () => ({ ...INITIAL, role: "hr" }),
    decline: (reason) => ({ type: "paper-decline", id: "rq-001", step: {
      status: "declined", by: "emp-hr", role: "hr", on: "2026-10-27",
      reason } }),
  },
  // An appraisal proposal declined after the cycle.
  "appr-proposal-decline": {
    start: () => ({ ...INITIAL, role: "hr" }),
    decline: (reason) => ({ type: "appr-proposal-decline", rec: {
      key: "cyc-1|emp-002", decision: "declined", byId: "emp-hr",
      on: "2026-10-27", reason } }),
  },
  // Tax returns: a VAT return settled by HR, sent back by finance.
  "tax-decline": {
    start: () => {
      const hr = personFor(TAX_DATA, "hr");
      let s: DemoState = { ...INITIAL, role: "hr", meId: null,
        seatGrants: [] };
      const purchases = vatView(s.payables, s.taxReturns, TAX_DAY, s)
        .docs.filter((x) => x.direction === "purchase");
      for (const doc of purchases) {
        s = reduce(s, taxAct(hr, { type: "tax-claim", docId: doc.id,
          claim: "full" }));
      }
      for (const box of ["2", "6", "7"] as const) {
        s = reduce(s, taxAct(hr, { type: "tax-portal", box,
          entry: { kind: "none" } }));
      }
      s = reduce(s, taxAct(hr, { type: "tax-step", ret: "vat" }));
      return { ...s, role: "employee", meId: financeHolder(TAX_DATA),
        seatGrants: ["finance_officer"] };
    },
    decline: (reason) => taxAct(financeHolder(TAX_DATA),
      { type: "tax-decline", ret: "vat", reason }),
  },
  // Fixed assets: a depreciation run, and a category setting change.
  "fa-run-decide": {
    start: () => ({ ...after({ type: "fa-run-prepare", month: "2026-10",
      by: PAY_MAKER, on: PAY_DAY }), role: "hr" }),
    decline: (reason) => ({ type: "fa-run-decide", id: "run-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  "fa-cat-decide": {
    start: () => ({ ...after({ type: "fa-cat-ask", category: "computer",
      life: 48, residualPct: 15, reason: "Longer use", by: PAY_MAKER,
      on: PAY_DAY }), role: "hr" }),
    decline: (reason) => ({ type: "fa-cat-decide", id: "chg-1",
      verdict: "decline", by: PAY_CHECKER, on: PAY_DAY, reason }),
  },
  // Air tickets: a claim by an employee, waiting for the chain.
  "at-claim-decline": {
    start: () => {
      const hr = personFor(AT_DATA, "hr");
      const emp = personFor(AT_DATA, "employee");
      const who = AT_DATA.people.people().find((p) => !p.uaeNational &&
        p.leftOn === null && p.id !== hr)?.id ?? emp;
      let s: DemoState = { ...INITIAL, role: "hr" };
      s = reduce(s, { type: "at-settings", by: hr, on: AT_DAY,
        enabled: true, bands: [{ minGrade: 1, terms: AT_TERMS }] });
      return reduce(s, { type: "at-claim", employeeId: who, by: who,
        on: AT_DAY, date: AT_DAY, route: "Dubai - Manila", amount: 100_000,
        fileName: "r.pdf", requestId: "req-1" });
    },
    decline: (reason) => ({ type: "at-claim-decline", id: claimId(1),
      by: personFor(AT_DATA, "hr"), on: AT_DAY, role: "hr", reason }),
  },
  // Temporary staff: a submitted timesheet the HR side can decline.
  "tmp-sheet-decline": {
    start: () => {
      const week = addDays(mondayOf(TMP_DAY), -7);
      const site = siteOfSeat(TMP_DATA, { ...INITIAL, role: "manager" })
        ?? "hq";
      const who = { on: TMP_DAY, by: TMP_HR };
      let s: DemoState = { ...INITIAL, role: "hr" };
      s = reduce(s, { type: "tmp-agency-add", name: "Zarqan Demo Staffing",
        licenceNo: "L-1", checkedOn: TMP_DAY, checkedBy: "HR",
        reviewOn: addDays(TMP_DAY, 365), ...who } as Action);
      s = reduce(s, { type: "tmp-worker-add", name: "Demo Temp",
        agencyId: "ag-1", trade: "Painter", rateFils: 1250, ...who } as
        Action);
      s = reduce(s, { type: "tmp-place", workerId: "wk-1", date: week,
        siteId: site, ...who } as Action);
      return reduce(s, { type: "tmp-sheet-enter", workerId: "wk-1",
        weekStart: week, days: [{ date: week, start: "08:00", end: "16:30",
          breakMin: 30 }], ...who } as Action);
    },
    decline: (reason) => ({ type: "tmp-sheet-decline", id: "ts-1", reason,
      on: TMP_DAY, by: TMP_HR } as Action),
  },
};
