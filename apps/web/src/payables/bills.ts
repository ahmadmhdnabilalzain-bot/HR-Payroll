import {
  billEvent,
  checkBill,
  computeDocumentVat,
  findDuplicates,
  isValidIsoDate,
  ledgerFils,
  vatRatesOn,
  type BillDraft,
  type BillFinding,
  type BillLine as EngineLine,
  type BillTreatment,
  type DecidedTreatment,
  type Duplicate,
  type PostingEventInput,
} from "@payroll/engine";
import type { Bill, BillLine, Fils, Supplier, TaxCode } from "./model";
import { isFils } from "./model";

/**
 * Bill arithmetic and checks, pure. The totals are sums of integers:
 * the total of a bill is its net plus its VAT, line by line, and
 * nothing else. VAT is only ever (a) typed from the document or (b)
 * worked out by the engine from the rule pack's rate on the bill's
 * date, for standard-rate lines, when the person asks for it.
 */
export const billNet = (b: Pick<Bill, "lines">): Fils =>
  b.lines.reduce((a, l) => a + l.net, 0);

export const billVat = (b: Pick<Bill, "lines">): Fils =>
  b.lines.reduce((a, l) => a + (l.vat ?? 0), 0);

/** Net plus VAT: what is owed to the supplier. */
export const billTotal = (b: Pick<Bill, "lines">): Fils =>
  billNet(b) + billVat(b);

const TREATMENT: Record<TaxCode, BillTreatment> = {
  SR: "standard", ZR: "zero-rated", EX: "exempt", OOS: "out-of-scope",
  UND: "undetermined" };

const DECIDED: Record<Exclude<TaxCode, "UND">, DecidedTreatment> = {
  SR: "standard", ZR: "zero", EX: "exempt", OOS: "out-of-scope" };

const lf = (n: Fils) => ledgerFils(BigInt(n));

function engineLine(l: BillLine): EngineLine {
  return { description: l.description, quantity: null, unitPrice: null,
    net: lf(l.net), vat: lf(l.vat ?? 0), accountCode: l.account === "" ?
      null : l.account, taxCode: l.taxCode, treatment: TREATMENT[l.taxCode] };
}

/** The bill as the engine's checks read it. */
export function draftOf(b: Bill, s: Supplier | undefined): BillDraft {
  const net = billNet(b);
  const vat = billVat(b);
  return { kind: "bill", supplier: { name: s?.name ?? null,
    address: s === undefined || s.address === "" ? null : s.address,
    trn: s === undefined || s.trn === "" ? null : s.trn },
  number: b.number === "" ? null : b.number,
  issueDate: b.issueDate === "" ? null : b.issueDate,
  supplyDate: null, dueDate: b.dueDate === "" ? null : b.dueDate,
  currency: "AED", exchangeRate: null, lines: b.lines.map(engineLine),
  stated: { net: lf(net), vat: lf(vat),
    gross: lf(b.printedTotal ?? net + vat) } };
}

export type Finding = Pick<BillFinding, "severity" | "path"> &
  { code: string };

/**
 * Every finding on a bill: the engine's checks (lines against totals,
 * VAT against the rate, dates, the TRN's shape) and the demo's own
 * (who it is from, a number, coding, a decided tax code). A finding of
 * severity "error" stops the bill being sent for sign-off; none says a
 * document is valid.
 */
export function findingsOf(b: Bill, s: Supplier | undefined): Finding[] {
  const out: Finding[] = [];
  const err = (code: string, path: string): void => {
    out.push({ code, severity: "error", path });
  };
  if (s === undefined) err("NO_SUPPLIER", "supplierId");
  if (b.number.trim() === "") err("NO_NUMBER", "number");
  if (!isValidIsoDate(b.issueDate)) err("BAD_DATE", "issueDate");
  if (b.dueDate !== "" && !isValidIsoDate(b.dueDate)) {
    err("BAD_DATE", "dueDate");
  }
  b.lines.forEach((l, i) => {
    if (l.description.trim() === "") err("NO_DESCRIPTION",
      `lines[${i}].description`);
    if (!isFils(l.net) || l.net === 0) err("LINE_NET", `lines[${i}].net`);
    if (l.account === "") err("UNCODED_LINE", `lines[${i}].account`);
    if (l.taxCode === "UND") err("TAX_NOT_DECIDED",
      `lines[${i}].taxCode`);
    if (l.vat === null || !isFils(l.vat)) err("VAT_NOT_ENTERED",
      `lines[${i}].vat`);
  });
  if (b.printedTotal !== null && !isFils(b.printedTotal)) {
    err("BAD_AMOUNT", "printedTotal");
  }
  if (b.lines.length > 0 && b.lines.every((l) => isFils(l.net))) {
    const own = new Set(out.map((f) => `${f.code}|${f.path}`));
    for (const f of checkBill(draftOf(b, s)).findings) {
      // The demo says these in its own words, once.
      if (f.code === "UNCODED_LINE") continue;
      if (!own.has(`${f.code}|${f.path}`)) out.push(f);
    }
  }
  return out;
}

export const blocking = (f: readonly Finding[]): Finding[] =>
  f.filter((x) => x.severity === "error");

/** Worked out by the engine from the rate pack on `date`. */
export type VatWork = { ok: true; vat: Record<string, Fils>;
  open: string[] } | { ok: false; code: string };

/**
 * The VAT the engine works out for the lines on `date`: standard-rate
 * lines at the pack's rate, rounded once for the document and shared
 * by largest remainder; every other treatment is nil. Lines with no
 * tax code decided are left out. Nothing is typed in for the person.
 */
export function workOutVat(lines: readonly BillLine[], date: string)
  : VatWork {
  if (!isValidIsoDate(date)) return { ok: false, code: "BAD_DATE" };
  try {
    const live = lines.filter((l) => l.taxCode !== "UND" && l.net > 0 &&
      isFils(l.net));
    const r = computeDocumentVat(live.map((l) => ({ id: l.id,
      net: lf(l.net), treatment: DECIDED[l.taxCode as Exclude<TaxCode,
        "UND">] })), vatRatesOn(date));
    const vat: Record<string, Fils> = {};
    for (const x of r.lines) vat[x.id] = Number(x.vat);
    return { ok: true, vat, open: r.unverified.map((u) => u.code) };
  } catch (e) {
    return { ok: false, code: e instanceof Error && "code" in e ?
      String((e as { code: unknown }).code) : "VAT_FAILED" };
  }
}

/** The other bills this one may repeat, by the engine's three checks. */
export function duplicatesOf(b: Bill, others: readonly Bill[]): Duplicate[] {
  const key = (x: Bill, committed: boolean) => ({ id: x.id,
    supplierId: x.supplierId, number: x.number === "" ? null : x.number,
    total: BigInt(billTotal(x)),
    issueDate: x.issueDate === "" ? null : x.issueDate,
    fileSha256: x.fileHash, committed });
  return findDuplicates(key(b, true), others
    .filter((x) => x.state !== "declined")
    .map((x) => key(x, x.state !== "draft")));
}

/** The event a booked bill gives the ledger: groups by account and tax. */
export function postingEventOf(b: Bill, s: Supplier | undefined)
  : PostingEventInput {
  return billEvent(draftOf(b, s));
}
