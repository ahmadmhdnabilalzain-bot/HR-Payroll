import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  XERO_LINE_LIMIT,
  buildExport,
  buildTrialBalance,
  checkMapEntry,
  decimalOf,
  guardText,
  journalsInRange,
  readClientChart,
  unmappedFor,
  writeCsv,
  type AccountFact,
  type AccountSums,
  type ClientMap,
  type ExportJournal,
  type ExportLayout,
} from "../src";

const CODES = ["1090", "1095", "2110", "5010", "5020", "5090"];
const NAMES: Record<string, string> = { "1090": "Released", "1095":
  "Control", "2110": "Salaries payable", "5010": "Salaries", "5020":
  "Housing", "5090": "Other pay" };
const MAP: ClientMap = new Map(CODES.map((c) => [c,
  { code: `C${c}`, name: `Client ${NAMES[c]}` }]));

const FACTS: AccountFact[] = CODES.map((code) => ({ code,
  name: NAMES[code]!, nameAr: "", type: code.startsWith("5") ? "expense"
    : code.startsWith("2") ? "liability" : "asset", accountClass: "normal",
  normalSide: code.startsWith("5") || code.startsWith("1") ? "debit"
    : "credit", contra: false, wrongSide: "show" }));

const j = (number: string, date: string, lines: [string, bigint, bigint][],
  memo = "m"): ExportJournal => ({ number, date, source: "Pay run", memo,
  reference: `auto:${number}`, lines: lines.map(([account, debit, credit]) =>
    ({ account, name: NAMES[account]!, debit, credit })) });

/** A minimal RFC 4180 reader for the files this module writes. */
function read(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\r") { /* CRLF */ }
    else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    }
    else cell += c;
  }
  return rows;
}

const cents = (t: string): bigint => {
  if (t === "") return 0n;
  const neg = t.startsWith("-");
  const [w, f] = t.replace("-", "").split(".");
  const v = BigInt(w!) * 100n + BigInt(f!);
  return neg ? -v : v;
};

const SAMPLE = [
  j("PR-0001", "2026-10-27", [["5010", 90000n, 0n], ["5020", 10000n, 0n],
    ["2110", 0n, 100000n]]),
  j("PF-0001", "2026-10-28", [["2110", 100000n, 0n], ["1090", 0n,
    100000n]], "File paid"),
];

describe("decimalOf", () => {
  it("writes exactly two places from fils, no floating point", () => {
    expect(decimalOf(0n)).toBe("0.00");
    expect(decimalOf(5n)).toBe("0.05");
    expect(decimalOf(93373094n)).toBe("933730.94");
    expect(decimalOf(-12345n)).toBe("-123.45");
    expect(decimalOf(9_223_372_036_854_775_807n))
      .toBe("92233720368547758.07");
  });
});

describe("the layouts", () => {
  it("generic: one row per line, the columns the owner named", () => {
    const r = buildExport({ layout: "generic", journals: SAMPLE });
    if (!r.ok) throw new Error(r.code);
    expect(r.table.header).toEqual(["Date", "Journal id", "Source",
      "Memo", "Account code", "Account name", "Debit", "Credit",
      "Currency", "Reference"]);
    expect(r.table.rows).toHaveLength(5);
    expect(r.totals).toEqual({ journals: 2, lines: 5, records: 5,
      debit: 200000n, credit: 200000n });
    const rows = read(writeCsv(r.table, { bom: false }));
    expect(rows[1]).toEqual(["2026-10-27", "PR-0001", "Pay run", "m",
      "5010", "Salaries", "900.00", "", "AED", "auto:PR-0001"]);
  });

  it("summary: one row per journal with its totals", () => {
    const r = buildExport({ layout: "summary", journals: SAMPLE });
    if (!r.ok) throw new Error(r.code);
    expect(r.totals.records).toBe(2);
    const rows = read(writeCsv(r.table, { bom: false }));
    expect(rows[1]!.slice(4, 7)).toEqual(["3", "1000.00", "1000.00"]);
  });

  it("xero: the guide's columns; narration and date on the first row only",
    () => {
      const r = buildExport({ layout: "xero", journals: SAMPLE,
        map: MAP });
      if (!r.ok) throw new Error(r.code);
      expect(r.table.header).toEqual(["Narration", "Date", "Description",
        "AccountCode", "TaxRate", "Amount"]);
      const rows = read(writeCsv(r.table, { bom: false }));
      expect(rows[1]).toEqual(["PR-0001 m", "27 Oct 2026", "m", "C5010",
        "", "900.00"]);
      expect(rows[2]![0]).toBe("");
      expect(rows[2]![1]).toBe("");
      expect(rows[3]).toEqual(["", "", "m", "C2110", "", "-1000.00"]);
    });

  it("xero: a real negative amount stays a number, never guarded", () => {
    const r = buildExport({ layout: "xero", journals: SAMPLE, map: MAP });
    if (!r.ok) throw new Error(r.code);
    const text = writeCsv(r.table, { bom: false });
    expect(text).toContain(",-1000.00\r\n");
    expect(text).not.toContain("'-1000.00");
  });

  it("qbo: the guide's six columns, the client's account name", () => {
    const r = buildExport({ layout: "qbo", journals: SAMPLE, map: MAP });
    if (!r.ok) throw new Error(r.code);
    expect(r.table.header).toEqual(["Journal No.", "Journal Date",
      "Account Name", "Journal/Description", "Debits", "Credits"]);
    const rows = read(writeCsv(r.table, { bom: false }));
    expect(rows[1]).toEqual(["PR-0001", "2026-10-27", "Client Salaries",
      "m", "900.00", ""]);
  });
});

describe("what stops a file", () => {
  it("an empty set is refused", () => {
    expect(buildExport({ layout: "generic", journals: [] }))
      .toEqual({ ok: false, code: "EXPORT_EMPTY" });
  });

  it("a journal that does not balance is refused, never written", () => {
    const bad = j("MJ-0001", "2026-10-27", [["5010", 100n, 0n],
      ["2110", 0n, 99n]]);
    expect(buildExport({ layout: "generic", journals: [bad] }))
      .toEqual({ ok: false, code: "EXPORT_UNBALANCED", journal:
        "MJ-0001" });
  });

  it("unmapped accounts are reported by code and block import-ready",
    () => {
      const part: ClientMap = new Map([["5010", { code: "400", name:
        "Pay" }]]);
      for (const layout of ["xero", "qbo"] as ExportLayout[]) {
        const r = buildExport({ layout, journals: SAMPLE, map: part });
        expect(r).toEqual({ ok: false, code: "EXPORT_UNMAPPED",
          unmapped: ["1090", "2110", "5020"] });
      }
      expect(unmappedFor("generic", SAMPLE, undefined)).toEqual([]);
      expect(buildExport({ layout: "generic", journals: SAMPLE }).ok)
        .toBe(true);
    });

  it("xero needs a code and qbo needs a name", () => {
    const codeOnly: ClientMap = new Map(CODES.map((c) => [c,
      { code: `C${c}`, name: "" }]));
    expect(buildExport({ layout: "xero", journals: SAMPLE,
      map: codeOnly }).ok).toBe(true);
    expect(buildExport({ layout: "qbo", journals: SAMPLE,
      map: codeOnly }).ok).toBe(false);
  });

  it("xero stops at the guide's 300 lines", () => {
    const many = Array.from({ length: 151 }, (_, i) =>
      j(`MJ-${i}`, "2026-10-01", [["5010", 1n, 0n], ["2110", 0n, 1n]]));
    const r = buildExport({ layout: "xero", journals: many, map: MAP });
    expect(r).toEqual({ ok: false, code: "EXPORT_TOO_MANY_LINES",
      limit: XERO_LINE_LIMIT, lines: 302 });
    expect(buildExport({ layout: "generic", journals: many }).ok).toBe(true);
  });
});

describe("the written file", () => {
  it("neutralises a formula in text, in every text cell", () => {
    expect(guardText("=1+1")).toBe("'=1+1");
    expect(guardText("  -x")).toBe("'  -x");
    expect(guardText("@sum")).toBe("'@sum");
    expect(guardText("+5")).toBe("'+5");
    expect(guardText("plain")).toBe("plain");
    const evil = j("MJ-0001", "2026-10-27", [["5010", 100n, 0n],
      ["2110", 0n, 100n]], "=HYPERLINK(\"x\")");
    const r = buildExport({ layout: "generic", journals: [evil] });
    if (!r.ok) throw new Error(r.code);
    expect(read(writeCsv(r.table, { bom: false }))[1]![3])
      .toBe("'=HYPERLINK(\"x\")");
  });

  it("the byte order mark and the demo line are options", () => {
    const r = buildExport({ layout: "generic", journals: SAMPLE });
    if (!r.ok) throw new Error(r.code);
    const bom = writeCsv(r.table, { bom: true, mark: "Demo, sample data" });
    expect(bom.charCodeAt(0)).toBe(0xfeff);
    expect(bom).toContain("\"Demo, sample data\"\r\n");
    const plain = writeCsv(r.table, { bom: false });
    expect(plain.charCodeAt(0)).not.toBe(0xfeff);
    expect(plain.startsWith("Date,")).toBe(true);
  });

  it("the checksum row: generic and summary only, and it matches", () => {
    for (const layout of ["generic", "summary"] as ExportLayout[]) {
      const r = buildExport({ layout, journals: SAMPLE, checksum: true });
      if (!r.ok) throw new Error(r.code);
      const rows = read(writeCsv(r.table, { bom: false }));
      expect(rows[0]![0]).toBe("Checksum");
      expect(Number(rows[0]![2])).toBe(r.totals.records);
      expect(cents(rows[0]![4]!)).toBe(r.totals.debit);
      expect(cents(rows[0]![6]!)).toBe(r.totals.credit);
    }
    for (const layout of ["xero", "qbo"] as ExportLayout[]) {
      const r = buildExport({ layout, journals: SAMPLE, map: MAP,
        checksum: true });
      if (!r.ok) throw new Error(r.code);
      expect(r.table.lead).toEqual([]);
    }
  });

  it("the date range takes both end days", () => {
    expect(journalsInRange(SAMPLE, "2026-10-28", "2026-10-28"))
      .toHaveLength(1);
    expect(journalsInRange(SAMPLE, null, null)).toHaveLength(2);
    expect(journalsInRange(SAMPLE, "2026-11-01", null)).toHaveLength(0);
  });
});

describe("the client's chart", () => {
  it("reads code and name, with or without a header", () => {
    const a = readClientChart([["code", "name"], ["400", "Pay"],
      ["210", "Payable"]]);
    expect(a).toEqual({ accounts: [{ code: "400", name: "Pay" },
      { code: "210", name: "Payable" }], problems: [], ok: true });
    expect(readClientChart([["400", "Pay"]]).ok).toBe(true);
  });

  it("reports empty, duplicate, long, unsafe and shaped-wrong rows", () => {
    const r = readClientChart([["code", "name"], ["", "x"], ["a", ""],
      ["400", "Pay"], ["400", "Again"], ["X".repeat(41), "n"],
      ["=cmd", "n"], ["1", "-name"], ["only"], ["1", "a", "b"]]);
    expect(r.ok).toBe(false);
    expect(r.problems.map((p) => [p.row, p.code])).toEqual([
      [2, "empty-code"], [3, "empty-name"], [5, "duplicate-code"],
      [6, "code-too-long"], [7, "unsafe-text"], [8, "unsafe-text"],
      [9, "wrong-columns"], [10, "wrong-columns"]]);
  });

  it("a mapping row names one of our accounts and one of theirs", () => {
    const ours = new Set(CODES);
    const chart = [{ code: "400", name: "Pay" }];
    const ok = { ours: "5010", client: { code: "400", name: "Pay" } };
    expect(checkMapEntry(ok, ours, chart)).toBeNull();
    expect(checkMapEntry({ ...ok, ours: "9999" }, ours, chart))
      .toBe("unknown-our-account");
    expect(checkMapEntry({ ...ok, client: { code: "401", name: "Pay" } },
      ours, chart)).toBe("not-in-chart");
    expect(checkMapEntry({ ...ok, client: { code: "=1", name: "Pay" } },
      ours, [])).toBe("unsafe-text");
    expect(checkMapEntry({ ...ok, client: { code: "", name: "" } },
      ours, [])).toBe("empty");
    expect(checkMapEntry(ok, ours, [])).toBeNull();
  });
});

// ---- the property: every exported total equals the trial balance --------

const account = fc.constantFrom(...CODES);
const amount = fc.bigInt({ min: 1n, max: 99_999_999_999n });
const day = fc.integer({ min: 1, max: 28 }).map((d) =>
  `2026-10-${String(d).padStart(2, "0")}`);

const balanced = fc.array(fc.record({ account, amount, debit: fc.boolean() }),
  { minLength: 1, maxLength: 6 }).chain((rows) => account.map((closing) => {
  const lines: [string, bigint, bigint][] = rows.map((r) => [r.account,
    r.debit ? r.amount : 0n, r.debit ? 0n : r.amount]);
  const net = rows.reduce((n, r) => n + (r.debit ? r.amount : -r.amount), 0n);
  if (net === 0n) {
    for (const [a, d, c] of [...lines]) lines.push([a, c, d]);
  } else lines.push(net > 0n ? [closing, 0n, net] : [closing, -net, 0n]);
  return lines;
}));

const journals = fc.array(fc.tuple(day, balanced), { minLength: 1,
  maxLength: 12 }).map((xs) => xs.map(([date, lines], i) =>
  j(`MJ-${String(i + 1).padStart(4, "0")}`, date, lines)));

function trialTotals(js: readonly ExportJournal[]) {
  const by = new Map<string, AccountSums>();
  for (const x of js) {
    for (const l of x.lines) {
      const s = by.get(l.account) ?? { code: l.account, openingDebit: 0n,
        openingCredit: 0n, debit: 0n, credit: 0n, maskedBefore: 0,
        maskedIn: 0 };
      s.debit += l.debit;
      s.credit += l.credit;
      by.set(l.account, s);
    }
  }
  return buildTrialBalance(FACTS, [...by.values()], true).totals;
}

describe("property: an export ties to the trial balance", () => {
  it("totals, written file and trial balance agree for any set and range",
    () => {
      fc.assert(fc.property(journals, day, day, (all, a, b) => {
        const [from, to] = a <= b ? [a, b] : [b, a];
        const set = journalsInRange(all, from, to);
        fc.pre(set.length > 0);
        const tb = trialTotals(set);
        for (const layout of ["generic", "summary", "xero", "qbo"] as
          ExportLayout[]) {
          const r = buildExport({ layout, journals: set, map: MAP,
            checksum: true });
          if (!r.ok) {
            // Only the line limit may stop a mapped set.
            expect(r.code).toBe("EXPORT_TOO_MANY_LINES");
            continue;
          }
          expect(r.totals.debit).toBe(r.totals.credit);
          expect(r.totals.debit).toBe(tb.debit);
          expect(r.totals.credit).toBe(tb.credit);
          const rows = read(writeCsv(r.table, { bom: true }));
          const data = rows.slice(r.table.lead.length + 1);
          expect(data).toHaveLength(r.totals.records);
          let d = 0n;
          let c = 0n;
          if (layout === "generic") {
            for (const x of data) { d += cents(x[6]!); c += cents(x[7]!); }
          } else if (layout === "summary") {
            for (const x of data) { d += cents(x[5]!); c += cents(x[6]!); }
          } else if (layout === "xero") {
            for (const x of data) {
              const v = cents(x[5]!);
              if (v > 0n) d += v; else c -= v;
            }
          } else {
            for (const x of data) { d += cents(x[4]!); c += cents(x[5]!); }
          }
          expect(d).toBe(tb.debit);
          expect(c).toBe(tb.credit);
          if (r.table.lead.length === 1) {
            expect(cents(rows[0]![4]!)).toBe(d);
            expect(cents(rows[0]![6]!)).toBe(c);
          }
        }
      }), { numRuns: 120 });
    });
});
