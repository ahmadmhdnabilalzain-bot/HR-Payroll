import { isValidIsoDate, vatRatesOn } from "@payroll/engine";
import type { CheckId, Doc, Finding } from "./model";
import { CHECK_IDS } from "./model";

/**
 * The invoice data checks. Pure: the same invoices on the same day give
 * the same findings, in the same order. Every amount is a whole number
 * of fils and every sum and comparison is on integers (bigint where a
 * product could be large), never a float.
 *
 * A pass says only that the data does not disagree with itself. It does
 * not say an invoice is valid, accepted or ready for any authority: the
 * field list of the UAE data dictionary is not applied (the engine marks
 * it unverified) and nothing here is sent anywhere.
 */
export const TRN_SHAPE = /^\d{15}$/;

const BPS = 10_000n;

/** Tax of a net at a rate in basis points, nearest fil, half up. */
export function vatAt(net: number, bps: bigint): number {
  const raw = BigInt(net) * bps;
  return Number((raw + BPS / 2n) / BPS);
}

const f = (d: Doc, check: CheckId, code: string, n = 0,
  more: Partial<Finding> = {}): Finding =>
  ({ check, code, docId: d.id, n, ...more });

function fieldsOf(d: Doc): Finding[] {
  const out: Finding[] = [];
  const add = (code: string, n = 0): void => {
    out.push(f(d, "fields", code, n));
  };
  if (d.number.trim() === "") add("NO_NUMBER");
  if (d.issueDate.trim() === "") add("NO_ISSUE_DATE");
  if (d.seller.name.trim() === "") add("NO_SELLER_NAME");
  if (d.buyer.name.trim() === "") add("NO_BUYER_NAME");
  if (d.lines.length === 0) add("NO_LINES");
  d.lines.forEach((l, i) => {
    if (l.description.trim() === "") add("NO_DESCRIPTION", i + 1);
    if (!Number.isSafeInteger(l.net) || l.net <= 0) add("LINE_NET", i + 1);
    if (l.taxCode === "UND") add("TAX_NOT_DECIDED", i + 1);
    if (l.vat === null) add("VAT_NOT_ENTERED", i + 1);
  });
  return out;
}

function trnOf(d: Doc): Finding[] {
  const out: Finding[] = [];
  const one = (who: "SELLER" | "BUYER", trn: string): void => {
    if (trn === "") out.push(f(d, "trn", `${who}_TRN_MISSING`));
    else if (!TRN_SHAPE.test(trn)) {
      out.push(f(d, "trn", `${who}_TRN_SHAPE`));
    }
  };
  one("SELLER", d.seller.trn);
  one("BUYER", d.buyer.trn);
  return out;
}

/**
 * Tax against net. A standard-rate line must carry the net times the
 * rate to the nearest fil; because the rounding level (per line or per
 * document) is not stated in the rule the engine reads, a line is let
 * through when it is within one fil of the exact figure, whichever way
 * it was rounded. Every other tax code carries no tax.
 */
function vatOf(d: Doc, asOf: string): Finding[] {
  const out: Finding[] = [];
  const on = isValidIsoDate(d.issueDate) ? d.issueDate : asOf;
  const bps = vatRatesOn(on).standardBps;
  let sumNet = 0;
  let sumVat = 0;
  let all = d.lines.length > 0;
  d.lines.forEach((l, i) => {
    if (l.vat === null || !Number.isSafeInteger(l.net)) {
      all = false;
      return;
    }
    sumNet += l.net;
    sumVat += l.vat;
    if (l.taxCode === "SR") {
      const off = BigInt(l.vat) * BPS - BigInt(l.net) * bps;
      if ((off < 0n ? -off : off) >= BPS) {
        out.push(f(d, "vat", "VAT_MISMATCH", i + 1,
          { stated: l.vat, expected: vatAt(l.net, bps) }));
      }
    } else if (l.taxCode !== "UND" && l.vat !== 0) {
      out.push(f(d, "vat", "VAT_NOT_NIL", i + 1,
        { stated: l.vat, expected: 0 }));
    }
  });
  if (all && d.statedTotal !== null && d.statedTotal !== sumNet + sumVat) {
    out.push(f(d, "vat", "TOTAL_MISMATCH", 0,
      { stated: d.statedTotal, expected: sumNet + sumVat }));
  }
  return out;
}

function datesOf(d: Doc, asOf: string): Finding[] {
  const out: Finding[] = [];
  const issue = d.issueDate.trim() === "" ? null
    : isValidIsoDate(d.issueDate) ? d.issueDate : "bad";
  if (issue === "bad") out.push(f(d, "dates", "BAD_ISSUE_DATE"));
  else if (issue !== null && issue > asOf) {
    out.push(f(d, "dates", "FUTURE_ISSUE_DATE"));
  }
  if (d.dueDate.trim() !== "") {
    if (!isValidIsoDate(d.dueDate)) out.push(f(d, "dates", "BAD_DUE_DATE"));
    else if (issue !== null && issue !== "bad" && d.dueDate < issue) {
      out.push(f(d, "dates", "DUE_BEFORE_ISSUE"));
    }
  }
  return out;
}

/** The number split into a series (its text before the last digits)
 * and its serial; null when it ends in no digits. */
export function serialOf(number: string): { series: string; serial: number;
  width: number } | null {
  const m = /^(.*?)(\d{1,12})$/.exec(number.trim());
  if (m === null) return null;
  const digits = m[2] ?? "";
  return { series: m[1] ?? "", serial: Number(digits),
    width: digits.length };
}

const norm = (n: string): string => n.trim().toUpperCase();

/** Unique per seller; sales numbers also run on without a gap. */
function numberingOf(docs: readonly Doc[]): Finding[] {
  const out: Finding[] = [];
  const seen = new Map<string, Doc[]>();
  for (const d of docs) {
    if (d.number.trim() === "") continue;
    const key = `${d.kind}|${d.seller.trn || d.seller.name}|${norm(d.number)}`;
    seen.set(key, [...(seen.get(key) ?? []), d]);
  }
  for (const group of seen.values()) {
    if (group.length > 1) {
      for (const d of group) {
        out.push(f(d, "numbering", "DUPLICATE_NUMBER", group.length,
          { other: d.number }));
      }
    }
  }
  const sales = docs.filter((d) => d.kind === "sales" &&
    d.number.trim() !== "");
  type Item = { d: Doc; serial: number; width: number };
  const series = new Map<string, Item[]>();
  for (const d of sales) {
    const s = serialOf(d.number);
    if (s === null) {
      out.push(f(d, "numbering", "NUMBER_FORMAT"));
      continue;
    }
    series.set(s.series, [...(series.get(s.series) ?? []),
      { d, serial: s.serial, width: s.width }]);
  }
  for (const [prefix, list] of series) {
    const sorted = [...list].sort((a, b) => a.serial - b.serial ||
      a.d.id.localeCompare(b.d.id));
    let prev: number | null = null;
    let latest = "";
    for (const x of sorted) {
      if (prev !== null && x.serial > prev + 1) {
        out.push(f(x.d, "numbering", "NUMBER_GAP", x.serial - prev - 1,
          { other: prefix + String(prev + 1).padStart(x.width, "0") }));
      }
      if (latest !== "" && x.d.issueDate !== "" &&
        x.d.issueDate < latest) {
        out.push(f(x.d, "numbering", "NUMBER_ORDER"));
      }
      if (x.d.issueDate > latest) latest = x.d.issueDate;
      prev = x.serial;
    }
  }
  return out;
}

export interface CheckRow {
  check: CheckId;
  total: number;
  passed: number;
  failing: number;
}

export interface Checked {
  docs: readonly Doc[];
  /** Every finding, in invoice order then check order. */
  findings: readonly Finding[];
  rows: readonly CheckRow[];
  /** Invoices with no finding at all. */
  clean: number;
}

/** Runs every check over the invoices as they stand on `asOf`. */
export function runChecks(docs: readonly Doc[], asOf: string): Checked {
  const own = docs.flatMap((d) => [...fieldsOf(d), ...trnOf(d),
    ...vatOf(d, asOf), ...datesOf(d, asOf)]);
  const all = [...own, ...numberingOf(docs)];
  const order = new Map(docs.map((d, i) => [d.id, i]));
  const rank = (x: Finding): number => CHECK_IDS.indexOf(x.check);
  const findings = [...all].sort((a, b) =>
    (order.get(a.docId) ?? 0) - (order.get(b.docId) ?? 0) ||
    rank(a) - rank(b) || a.n - b.n || a.code.localeCompare(b.code));
  const rows = CHECK_IDS.map((check): CheckRow => {
    const bad = new Set(findings.filter((x) => x.check === check)
      .map((x) => x.docId));
    return { check, total: docs.length, passed: docs.length - bad.size,
      failing: bad.size };
  });
  const dirty = new Set(findings.map((x) => x.docId));
  return { docs, findings, rows, clean: docs.length - dirty.size };
}

/** Does this invoice fail this check? */
export const fails = (c: Checked, docId: string, check: CheckId): boolean =>
  c.findings.some((x) => x.docId === docId && x.check === check);

export const findingsFor = (c: Checked, docId: string): Finding[] =>
  c.findings.filter((x) => x.docId === docId);
