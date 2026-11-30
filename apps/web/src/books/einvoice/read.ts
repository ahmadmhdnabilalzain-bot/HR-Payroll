import {
  checkBill,
  draftFromReading,
  einvoiceTieOut,
  EngineError,
  isValidIsoDate,
  readInvoiceXml,
  XML_LIMITS,
  type Duplicate,
  type EinvoiceTieOut,
  type InvoiceXmlReading,
  type XmlField,
} from "@payroll/engine";
import { sha256 } from "@payroll/tenant";
import { duplicatesOf, findingsOf, workOutVat, type Finding }
  from "../../payables/bills";
import { EXPENSE_ACCOUNTS } from "../../payables/chart";
import { MAX_FILS, type Bill, type Supplier, type SupplierFields,
  type TaxCode } from "../../payables/model";
import { reducePayables, type PayablesAction } from "../../payables/state";
import { supplierOf, world } from "../../payables/world";

/**
 * Reading a structured invoice file into a DRAFT bill, pure. The
 * engine's strict reader copies fields by element path; nothing here
 * says the file is right, valid or accepted by anyone. The draft is
 * saved through the payables module's own `pay-bill-save` action, so a
 * file can only ever add a new draft: it has no way to change a bill
 * that exists.
 */
export type Host = Parameters<typeof reducePayables>[0];

/** Why a file is refused: the engine's own codes plus these. */
export type Refusal = "EMPTY" | "NOT_XML" | "TOO_LARGE" | "CREDIT_NOTE" |
  "FOREIGN_CURRENCY" | "BAD_DATE" | "BAD_AMOUNT" | "XML_DOCTYPE" |
  "XML_ENTITY" | "XML_PI" | "XML_SYNTAX" | "XML_TOO_LARGE" |
  "XML_TOO_DEEP" | "XML_NOT_AN_INVOICE";

export type ReadResult = { ok: true; value: Read } |
  { ok: false; code: Refusal; detail: string };

export interface LineView {
  description: string;
  net: number;
  vat: number | null;
  /** From the chart only; null when no single account fits. */
  account: string | null;
  /** The word of the description that matched the account's name. */
  accountWord: string | null;
  /** SR only when the VAT read equals the rule pack's standard rate. */
  taxCode: TaxCode | null;
  netPath: string;
  vatPath: string | null;
}

export interface Read {
  fileName: string;
  /** SHA-256 of the file text (hex). */
  digest: string;
  reading: InvoiceXmlReading;
  number: string;
  issueDate: string;
  dueDate: string;
  supplier: { name: string; trn: string; address: string };
  /** The supplier on file with this TRN, or null. */
  match: Supplier | null;
  /** What a new supplier draft would hold; null when it cannot. */
  newSupplier: SupplierFields | null;
  lines: LineView[];
  stated: { net: number; vat: number; gross: number | null };
  tie: EinvoiceTieOut;
  /** Checks of the file's own figures (the engine's). */
  fileFindings: Finding[];
  /** Names the file did not have (never guessed). */
  absent: string[];
}

const digits = (t: string): string => t.replace(/\D/g, "");
const named = (fs: readonly XmlField[], n: string): XmlField | undefined =>
  fs.find((f) => f.name === n);

const STOP = new Set(["and", "costs", "cost", "fees", "fee", "expensed",
  "staff", "non", "government", "the", "for", "with"]);
const words = (t: string): string[] => (t.toLowerCase()
  .match(/[a-z]{3,}/g) ?? []).map((w) => w.replace(/s$/, ""))
  .filter((w) => !STOP.has(w));

/** The one chart account whose name shares a word with the line. */
function accountFor(description: string):
  { account: string; word: string } | null {
  const mine = new Set(words(description));
  const hits = EXPENSE_ACCOUNTS.flatMap((a) => {
    const w = words(a.en).find((x) => mine.has(x));
    return w === undefined ? [] : [{ account: a.code, word: w }];
  });
  return hits.length === 1 ? hits[0]! : null;
}

/** Reads the file text. Never throws; a refusal says why. */
export function readFile(text: string, fileName: string,
  suppliers: readonly Supplier[]): ReadResult {
  const no = (code: Refusal, detail = ""): ReadResult =>
    ({ ok: false, code, detail });
  if (text.trim() === "") return no("EMPTY");
  if (text.length > XML_LIMITS.bytes ||
    new TextEncoder().encode(text).length > XML_LIMITS.bytes) {
    return no("TOO_LARGE");
  }
  if (!/^\s*<[?!A-Za-z_]/.test(text.replace(/^﻿/, ""))) {
    return no("NOT_XML");
  }
  let reading: InvoiceXmlReading;
  try {
    reading = readInvoiceXml(text);
  } catch (e) {
    const code = e instanceof EngineError ? e.code : "XML_SYNTAX";
    return no(code as Refusal);
  }
  if (reading.kind === "credit-note") return no("CREDIT_NOTE");
  const f = (n: string) => named(reading.head, n)?.value ?? "";
  const currency = f("currency").trim().toUpperCase();
  if (currency !== "" && currency !== "AED") {
    return no("FOREIGN_CURRENCY", currency.slice(0, 8));
  }
  for (const n of ["issueDate", "dueDate", "supplyDate"]) {
    if (f(n) !== "" && !isValidIsoDate(f(n))) return no("BAD_DATE", n);
  }
  const draft = draftFromReading(reading);
  const big = (v: bigint): boolean => v > BigInt(MAX_FILS);
  if (big(draft.stated.net) || big(draft.stated.vat) ||
    big(draft.stated.gross) || draft.lines.some((l) => big(l.net) ||
    big(l.vat))) return no("BAD_AMOUNT");
  const lineField = (i: number, n: string): XmlField | undefined =>
    named(reading.lines[i]?.fields ?? [], n);
  const dates = (n: string): string => isValidIsoDate(f(n)) ? f(n) : "";
  const issueDate = dates("issueDate");
  const lines0 = draft.lines.map((l, i) => ({
    description: l.description.trim(), net: Number(l.net),
    vat: lineField(i, "vat") === undefined ? null : Number(l.vat) }));
  const std = workOutVat(lines0.map((l, i) => ({ id: `l${i}`,
    description: l.description, net: l.net, vat: l.vat, account: "",
    taxCode: "SR" as const })), issueDate);
  const lines: LineView[] = lines0.map((l, i) => {
    const hit = accountFor(l.description);
    const sr = std.ok && l.vat !== null && l.vat > 0 &&
      std.vat[`l${i}`] === l.vat;
    return { ...l, account: hit?.account ?? null,
      accountWord: hit?.word ?? null, taxCode: sr ? "SR" : null,
      netPath: lineField(i, "net")?.path ?? "",
      vatPath: lineField(i, "vat")?.path ?? null };
  });
  const sup = { name: named(reading.supplier, "name")?.value ?? "",
    trn: digits(named(reading.supplier, "trn")?.value ?? ""),
    address: named(reading.supplier, "address")?.value ?? "" };
  const match = sup.trn === "" ? null :
    suppliers.find((x) => x.trn === sup.trn) ?? null;
  const newOk = match === null && sup.name.trim() !== "" &&
    (sup.trn === "" || /^\d{15}$/.test(sup.trn));
  const tie = einvoiceTieOut({ lines: lines0.map((l) => ({
    net: BigInt(l.net), vat: l.vat === null ? null : BigInt(l.vat) })),
  stated: draft.stated });
  const hasGross = named(reading.totals, "gross") !== undefined;
  const skip = new Set(["UNCODED_LINE", "TAX_NOT_DECIDED"]);
  const fileFindings = checkBill(draft).findings
    .filter((x) => !skip.has(x.code))
    .map((x) => ({ code: x.code, severity: x.severity, path: x.path }));
  return { ok: true, value: { fileName, digest: sha256(text), reading,
    number: f("number").trim(), issueDate, dueDate: dates("dueDate"),
    supplier: sup, match,
    newSupplier: newOk ? { name: sup.name.trim(), nameAr: "",
      trn: sup.trn, address: sup.address.trim() } : null,
    lines, stated: { net: Number(draft.stated.net),
      vat: Number(draft.stated.vat),
      gross: hasGross ? Number(draft.stated.gross) : null },
    tie, fileFindings, absent: reading.absent } };
}

export interface Options {
  /** Put the chart's suggested account and tax code on the lines. */
  apply: boolean;
  /** Add the file's supplier as a new supplier when none matches. */
  newSupplier: boolean;
}

export interface Plan {
  /** The reducer took every step: the draft will exist. */
  ok: boolean;
  actions: PayablesAction[];
  billId: string;
  supplierId: string | null;
  /** Checks on the draft as it will be saved. */
  findings: Finding[];
  dups: Duplicate[];
  /** Findings plus duplicates: what the audit trail counts. */
  count: number;
}

/**
 * The steps that add the draft, tried on a copy of the state with the
 * payables reducer itself, so what is shown is what will happen (a
 * seat that may not work in payables gets `ok: false`).
 */
export function planImport(r: Read, o: Options, host: Host, by: string,
  on: string): Plan {
  const actions: PayablesAction[] = [];
  let supplierId = r.match?.id ?? null;
  if (r.match === null && o.newSupplier && r.newSupplier !== null) {
    actions.push({ type: "pay-supplier-add", fields: r.newSupplier, by,
      on, acct: null });
    supplierId = `sup-${host.payables.next.supplier}`;
  }
  const lines = r.lines.map((l) => ({ description: l.description,
    net: l.net, vat: l.vat, account: o.apply ? l.account ?? "" : "",
    taxCode: o.apply ? l.taxCode ?? "UND" : "UND" as TaxCode }));
  const input = { id: "", supplierId: supplierId ?? "", number: r.number,
    issueDate: r.issueDate, dueDate: r.dueDate, lines,
    printedTotal: r.stated.gross, source: "reading" as const,
    fromDraft: null, fileHash: r.digest };
  actions.push({ type: "pay-bill-save", bill: input, by, on });
  const before = world(host.payables);
  const after = actions.reduce((h, a) => reducePayables(h, a), host);
  const w = world(after.payables);
  const ok = w.bills.length === before.bills.length + 1 &&
    (supplierId === null || supplierOf(w, supplierId) !== undefined);
  const billId = `bill-${host.payables.next.bill}`;
  const bill: Bill = { id: billId, supplierId: supplierId ?? "",
    number: r.number, issueDate: r.issueDate, dueDate: r.dueDate,
    lines: lines.map((l, i) => ({ ...l, id: `${billId}-l${i + 1}` })),
    printedTotal: r.stated.gross, state: "draft", source: "reading",
    fromDraft: null, fileHash: r.digest, dupReason: "", by, on,
    submittedBy: null, decidedBy: null, decidedOn: null,
    decideReason: "" };
  const seen = new Set<string>();
  const findings = [...findingsOf(bill, supplierId === null ? undefined
    : supplierOf(w, supplierId)), ...r.fileFindings].filter((x) => {
    const k = `${x.code}|${x.path}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
  const dups = duplicatesOf(bill, before.bills);
  return { ok, actions, billId, supplierId, findings, dups,
    count: findings.length + dups.length };
}
