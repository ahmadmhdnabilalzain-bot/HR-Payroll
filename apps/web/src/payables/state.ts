import { isValidIsoDate } from "@payroll/engine";
import { cleanIban, ibanValid } from "../demo/data/governance";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { GrantId } from "../nav/seats";
import { seatOfState, maySign, mayWork, type Seat } from "./access";
import { blocking, duplicatesOf, findingsOf } from "./bills";
import {
  isFils,
  PAYABLES_INITIAL,
  type PayAcct,
  type BankChange,
  type Batch,
  type Bill,
  type BillLine,
  type PayablesSlice,
  type PayablesState,
  type SupplierFields,
  TAX_CODES,
} from "./model";
import { isExpenseAccount } from "./chart";
import { SEED_BATCHES } from "./seed";
import {
  batchOf,
  holdingBatch,
  holdOf,
  isLive,
  pendingChange,
  bankOf,
  supplierOf,
  world,
} from "./world";

/** What a person types for one line; ids are made in the reducer. */
export type LineInput = Omit<BillLine, "id">;

export interface BillInput {
  /** "" for a new bill. */
  id: string;
  supplierId: string;
  number: string;
  issueDate: string;
  dueDate: string;
  lines: LineInput[];
  printedTotal: number | null;
  source: Bill["source"];
  fromDraft: string | null;
  fileHash: string | null;
}

export type PayablesAction =
  | { type: "pay-supplier-add"; fields: SupplierFields; by: string;
    on: string; acct: { acct: PayAcct; reason: string } | null }
  | { type: "pay-supplier-edit"; id: string; fields: SupplierFields;
    by: string }
  | { type: "pay-acct-request"; supplierId: string; acct: PayAcct;
    reason: string; by: string; on: string }
  | { type: "pay-acct-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pay-acct-undo"; id: string; by: string }
  | { type: "pay-bill-save"; bill: BillInput; by: string; on: string }
  | { type: "pay-bill-submit"; id: string; by: string; dupReason: string }
  | { type: "pay-bill-takeback"; id: string; by: string }
  | { type: "pay-bill-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pay-bill-undo"; id: string; by: string }
  | { type: "pay-batch-create"; billIds: string[]; by: string; on: string }
  | { type: "pay-batch-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "pay-batch-undo"; id: string; by: string }
  | { type: "pay-batch-paid"; id: string; by: string; on: string }
  | { type: "pay-stmt-add"; date: string; text: string; amount: number;
    by: string };

export const PAYABLES_TYPES = ["pay-supplier-add", "pay-supplier-edit",
  "pay-acct-request", "pay-acct-decide", "pay-acct-undo", "pay-bill-save",
  "pay-bill-submit", "pay-bill-takeback", "pay-bill-decide",
  "pay-bill-undo", "pay-batch-create", "pay-batch-decide",
  "pay-batch-undo", "pay-batch-paid", "pay-stmt-add"] as const;

type Host = PayablesSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

const TRN = /^\d{15}$/;
const MAX_LINES = 50;

function fieldsOk(f: SupplierFields): SupplierFields | null {
  const name = clean(f.name, 200);
  const trn = f.trn.replace(/\s+/g, "");
  if (name === "" || (trn !== "" && !TRN.test(trn))) return null;
  return { name, nameAr: clean(f.nameAr, 200), trn,
    address: clean(f.address, 300) };
}

function acctOk(b: PayAcct): PayAcct | null {
  const iban = cleanIban(b.iban);
  const bankName = clean(b.bankName, 100);
  return ibanValid(iban) && bankName !== "" ? { iban, bankName } : null;
}

const reasonOk = (r: string): boolean => clean(r, 300).length >= 3;

function trnTaken(s: PayablesState, trn: string, except: string): boolean {
  return trn !== "" && world(s).suppliers.some((x) => x.trn === trn &&
    x.id !== except);
}

function lineOf(l: LineInput, id: string): BillLine | null {
  if (!(TAX_CODES as readonly string[]).includes(l.taxCode)) return null;
  if (!isFils(l.net) || (l.vat !== null && !isFils(l.vat))) return null;
  if (l.account !== "" && !isExpenseAccount(l.account)) return null;
  return { id, description: clean(l.description, 200), net: l.net,
    vat: l.vat, account: l.account, taxCode: l.taxCode };
}

function billOk(i: BillInput, id: string, by: string, on: string,
  base: Bill | undefined): Bill | null {
  if (i.lines.length === 0 || i.lines.length > MAX_LINES) return null;
  const lines = i.lines.map((l, k) => lineOf(l, `${id}-l${k + 1}`));
  if (lines.some((l) => l === null)) return null;
  if (i.printedTotal !== null && !isFils(i.printedTotal)) return null;
  const date = (d: string): string => isValidIsoDate(d) ? d : "";
  return { id, supplierId: i.supplierId, number: clean(i.number, 80),
    issueDate: date(i.issueDate), dueDate: date(i.dueDate),
    lines: lines as BillLine[], printedTotal: i.printedTotal, state: "draft",
    source: i.source, fromDraft: i.fromDraft, fileHash: i.fileHash,
    dupReason: "", by: base?.by ?? by, on: base?.on ?? on,
    submittedBy: null, decidedBy: null, decidedOn: null, decideReason: "" };
}

const swap = <T extends { id: string }>(xs: T[], id: string,
  f: (x: T) => T): T[] => xs.map((x) => x.id === id ? f(x) : x);

export function reducePayables<S extends Host>(s: S, a: PayablesAction): S {
  const p = s.payables;
  const seat = seatOfState(s);
  const set = (next: Partial<PayablesState>): S =>
    ({ ...s, payables: { ...p, ...next } });
  if (!mayWork(seat)) return s;
  const w = world(p);
  switch (a.type) {
    case "pay-supplier-add": {
      const f = fieldsOk(a.fields);
      const b = a.acct === null ? null : acctOk(a.acct.acct);
      if (f === null || trnTaken(p, f.trn, "") ||
        (a.acct !== null && (b === null || !reasonOk(a.acct.reason)))) {
        return s;
      }
      const id = `sup-${p.next.supplier}`;
      const change: BankChange[] = b === null || a.acct === null ? [] : [{
        id: `chg-${p.next.change}`, supplierId: id, acct: b,
        reason: clean(a.acct.reason, 300), by: a.by, on: a.on,
        state: "waiting", decidedBy: null, decidedOn: null,
        declineReason: "" }];
      return set({ suppliers: [...p.suppliers, { id, ...f, by: a.by,
        on: a.on }], changes: [...p.changes, ...change],
      next: { ...p.next, supplier: p.next.supplier + 1,
        change: p.next.change + change.length } });
    }
    case "pay-supplier-edit": {
      const f = fieldsOk(a.fields);
      if (f === null || supplierOf(w, a.id) === undefined ||
        trnTaken(p, f.trn, a.id)) return s;
      return set({ edits: { ...p.edits, [a.id]: f } });
    }
    case "pay-acct-request": {
      const b = acctOk(a.acct);
      if (b === null || !reasonOk(a.reason) ||
        supplierOf(w, a.supplierId) === undefined ||
        pendingChange(w, a.supplierId) !== undefined ||
        bankOf(w, a.supplierId)?.iban === b.iban) return s;
      return set({ changes: [...p.changes, { id: `chg-${p.next.change}`,
        supplierId: a.supplierId, acct: b, reason: clean(a.reason, 300),
        by: a.by, on: a.on, state: "waiting", decidedBy: null,
        decidedOn: null, declineReason: "" }],
      next: { ...p.next, change: p.next.change + 1 } });
    }
    case "pay-acct-decide": {
      const c = p.changes.find((x) => x.id === a.id);
      if (c === undefined || c.state !== "waiting" || c.by === a.by ||
        !maySign(seat)) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ changes: swap(p.changes, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "signed-off" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        declineReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "" })) });
    }
    case "pay-acct-undo": {
      const c = p.changes.find((x) => x.id === a.id);
      if (c === undefined || c.state === "waiting" || c.decidedBy !== a.by ||
        w.batches.some((b) => isLive(b) && b.billIds.some((id) =>
          w.bills.find((x) => x.id === id)?.supplierId === c.supplierId)) ||
        pendingChange(w, c.supplierId) !== undefined) return s;
      return set({ changes: swap(p.changes, a.id, (x) => ({ ...x,
        state: "waiting", decidedBy: null, decidedOn: null,
        declineReason: "" })) });
    }
    case "pay-bill-save": {
      const base = a.bill.id === "" ? undefined :
        p.bills.find((x) => x.id === a.bill.id);
      if (a.bill.id !== "" && (base === undefined ||
        base.state !== "draft" || base.by !== a.by)) return s;
      const id = base?.id ?? `bill-${p.next.bill}`;
      const bill = billOk(a.bill, id, a.by, a.on, base);
      if (bill === null) return s;
      return base === undefined
        ? set({ bills: [...p.bills, bill],
          next: { ...p.next, bill: p.next.bill + 1 } })
        : set({ bills: swap(p.bills, id, () => bill) });
    }
    case "pay-bill-submit": {
      const b = p.bills.find((x) => x.id === a.id);
      if (b === undefined || b.state !== "draft" || b.by !== a.by) return s;
      if (blocking(findingsOf(b, supplierOf(w, b.supplierId))).length > 0) {
        return s;
      }
      const dup = duplicatesOf(b, w.bills).length > 0;
      if (dup && !reasonOk(a.dupReason)) return s;
      return set({ bills: swap(p.bills, a.id, (x) => ({ ...x,
        state: "waiting", submittedBy: a.by,
        dupReason: dup ? clean(a.dupReason, 300) : "" })) });
    }
    case "pay-bill-takeback": {
      const b = p.bills.find((x) => x.id === a.id);
      if (b === undefined || b.state !== "waiting" ||
        b.submittedBy !== a.by) return s;
      return set({ bills: swap(p.bills, a.id, (x) => ({ ...x,
        state: "draft", submittedBy: null })) });
    }
    case "pay-bill-decide": {
      const b = p.bills.find((x) => x.id === a.id);
      if (b === undefined || b.state !== "waiting" || !maySign(seat) ||
        a.by === b.by || a.by === b.submittedBy) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ bills: swap(p.bills, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "booked" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        decideReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "" })) });
    }
    case "pay-bill-undo": {
      const b = p.bills.find((x) => x.id === a.id);
      if (b === undefined || b.decidedBy !== a.by ||
        (b.state !== "booked" && b.state !== "declined") ||
        holdingBatch(w, b.id) !== undefined) return s;
      return set({ bills: swap(p.bills, a.id, (x) => ({ ...x,
        state: "waiting", decidedBy: null, decidedOn: null,
        decideReason: "" })) });
    }
    case "pay-batch-create": {
      const ids = [...new Set(a.billIds)];
      if (ids.length === 0 || ids.length > 100 ||
        ids.some((id) => holdOf(w, id) !== null)) return s;
      const n = SEED_BATCHES.length + p.next.batch;
      return set({ batches: [...p.batches, { id: `batch-${p.next.batch}`,
        ref: `PB-${String(n).padStart(4, "0")}`, billIds: ids,
        state: "waiting", by: a.by, on: a.on, decidedBy: null,
        decidedOn: null, decideReason: "", paidBy: null, paidOn: null }],
      next: { ...p.next, batch: p.next.batch + 1 } });
    }
    case "pay-batch-decide": {
      const b = p.batches.find((x) => x.id === a.id);
      if (b === undefined || b.state !== "waiting" || !maySign(seat) ||
        a.by === b.by) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      if (a.verdict === "sign-off" && stoppedBy(w, b) !== null) return s;
      return set({ batches: swap(p.batches, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "signed-off" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        decideReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "",
        ...(a.verdict === "sign-off" ? { signedAccts: acctsOf(w, b) }
          : {}) })) });
    }
    case "pay-batch-undo": {
      const b = p.batches.find((x) => x.id === a.id);
      if (b === undefined || b.decidedBy !== a.by ||
        (b.state !== "signed-off" && b.state !== "declined")) return s;
      const taken = b.state === "declined" && b.billIds.some((id) =>
        holdingBatch(w, id) !== undefined);
      if (taken) return s;
      return set({ batches: swap(p.batches, a.id, (x) => {
        const back = { ...x, state: "waiting" as const, decidedBy: null,
          decidedOn: null, decideReason: "" };
        delete back.signedAccts;
        return back;
      }) });
    }
    case "pay-batch-paid": {
      const b = p.batches.find((x) => x.id === a.id);
      if (b === undefined || b.state !== "signed-off" ||
        stoppedBy(w, b) !== null) return s;
      return set({ batches: swap(p.batches, a.id, (x) => ({ ...x,
        state: "paid", paidBy: a.by, paidOn: a.on })) });
    }
    case "pay-stmt-add": {
      const text = clean(a.text, 120);
      if (text === "" || !isValidIsoDate(a.date) || !isFils(a.amount) ||
        a.amount === 0) return s;
      return set({ statement: [...p.statement, { id: `stm-${p.next.stmt}`,
        date: a.date, text, amount: a.amount, by: a.by }],
      next: { ...p.next, stmt: p.next.stmt + 1 } });
    }
  }
}

/**
 * Why a batch may not be signed off or paid right now: a supplier with
 * a payment account change waiting, or none signed off. The bill's own
 * state is checked by the batch holding it (a held bill cannot change).
 */
export function stoppedBy(w: ReturnType<typeof world>, b: Batch):
  string | null {
  for (const id of b.billIds) {
    const bill = w.bills.find((x) => x.id === id);
    if (bill === undefined) return id;
    if (pendingChange(w, bill.supplierId) !== undefined) return id;
    const now = bankOf(w, bill.supplierId);
    if (now === null) return id;
    // The account the signer saw is the account that is paid.
    const seen = b.signedAccts?.[bill.supplierId];
    if (seen !== undefined && seen !== now.iban) return id;
  }
  return null;
}

/** Each supplier's payment account (IBAN) as the signer sees it now. */
function acctsOf(w: ReturnType<typeof world>, b: Batch)
  : Record<string, string> {
  const out: Record<string, string> = {};
  for (const id of b.billIds) {
    const sup = w.bills.find((x) => x.id === id)?.supplierId;
    const now = sup === undefined ? null : bankOf(w, sup);
    if (sup !== undefined && now !== null) out[sup] = now.iban;
  }
  return out;
}

export { PAYABLES_INITIAL, batchOf };
export type { PayablesSlice, PayablesState };
