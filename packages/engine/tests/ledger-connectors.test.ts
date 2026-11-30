import { describe, expect, it } from "vitest";
import {
  CONNECTOR_IDS,
  buildConnectorFile,
  checkJournalText,
  decimalOf,
  faultyParties,
  filsOf,
  parseDelimited,
  partyTable,
  readParties,
  runJournalFile,
  sampleParties,
  targetOf,
  writeCsv,
  type ConnectorId,
  type ExportJournal,
  type PartyKind,
} from "../src";

const NAMES: Record<string, string> = { "2110": "Salaries payable",
  "5010": "Salaries expense", "5020": "Housing allowance",
  "1090": "Released, not cleared" };
const map = (c: string) => NAMES[c] === undefined ? undefined
  : { code: `9${c}`, name: NAMES[c]! };
const OPTS = { currency: "AED", accountOf: map };

const j = (number: string, date: string, lines: [string, bigint, bigint][],
  memo = "Pay run"): ExportJournal => ({ number, date, source: "Pay run",
  memo, reference: `auto:${number}`, lines: lines.map(([account, debit,
    credit]) => ({ account, name: NAMES[account] ?? account, debit,
    credit })) });

const JOURNALS = [
  j("PR-0001", "2026-10-27", [["5010", 1234567n, 0n],
    ["5020", 300050n, 0n], ["2110", 0n, 1534617n]]),
  j("PR-0002", "2026-10-28", [["1090", 5n, 0n], ["2110", 0n, 5n]],
    "=SUM(A1)"),
];
const TOTAL = 1534617n + 5n;
const IDS = [...CONNECTOR_IDS] as ConnectorId[];

describe("the eight connectors", () => {
  it("name the eight targets, each with its own header", () => {
    expect(IDS).toEqual(["xero", "quickbooks", "zoho", "tally", "sap",
      "oracle", "odoo", "dynamics"]);
    const heads = IDS.map((id) => targetOf(id).header.join("|"));
    expect(new Set(heads).size).toBe(8);
  });

  it.each(IDS)("%s: debits equal credits and tie to the books", (id) => {
    const r = runJournalFile(id, JOURNALS, OPTS, true);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.debit).toBe(TOTAL);
    expect(r.credit).toBe(TOTAL);
    expect(r.records).toBe(5);
    expect(r.check.ok).toBe(true);
    expect(r.check.debit).toBe(TOTAL);
    expect(r.text.startsWith(String.fromCharCode(0xfeff))).toBe(true);
    const rows = parseDelimited(r.text);
    expect(rows[0]).toEqual([...targetOf(id).header]);
    expect(rows.filter((x) => x.length > 1)).toHaveLength(6);
  });

  it.each(IDS)("%s: a memo that starts with = is written as text", (id) => {
    const r = runJournalFile(id, JOURNALS, OPTS, false);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.text).toContain("'=SUM(A1)");
    expect(r.text).not.toMatch(/(^|,)=SUM/m);
  });

  it("writes each target's own layout", () => {
    const text = (id: ConnectorId): string[][] => {
      const r = runJournalFile(id, JOURNALS, OPTS, false);
      if (!r.ok) throw new Error(r.code);
      return parseDelimited(r.text);
    };
    // Xero: signed amount, day/month/year.
    const x = text("xero");
    expect(x[1]![1]).toBe("27/10/2026");
    expect(x[1]![5]).toBe("12345.67");
    expect(x[3]![5]).toBe("-15346.17");
    // QuickBooks: month/day/year, account by name, two columns.
    const q = text("quickbooks");
    expect(q[1]![1]).toBe("10/27/2026");
    expect(q[1]![2]).toBe("Salaries expense");
    expect(q[3]![4]).toBe("15346.17");
    // Zoho: ISO date, journal type both.
    expect(text("zoho")[1]![4]).toBe("both");
    expect(text("zoho")[1]![0]).toBe("2026-10-27");
    // Tally: Dr and Cr with a positive amount.
    const t = text("tally");
    expect([t[1]![4], t[3]![4]]).toEqual(["Dr", "Cr"]);
    expect(t[1]![0]).toBe("20261027");
    // SAP: record key and line number, 0.00 on the empty side.
    const s = text("sap");
    expect([s[1]![0], s[1]![1], s[4]![0], s[4]![1]])
      .toEqual(["1", "0", "2", "0"]);
    expect(s[1]![8]).toBe("0.00");
    // Oracle: status NEW and the account in segment 1.
    const o = text("oracle");
    expect([o[1]![0], o[1]![2], o[1]![8]]).toEqual(["NEW", "2026/10/27",
      "95010"]);
    // Odoo: the entry's own fields on its first line only.
    const d = text("odoo");
    expect([d[1]![0], d[2]![0], d[3]![0], d[4]![0]])
      .toEqual(["PR-0001", "", "", "PR-0002"]);
    // Dynamics: line numbers in steps of 10000.
    const y = text("dynamics");
    expect([y[1]![2], y[2]![2], y[5]![2]]).toEqual(["10000", "20000",
      "50000"]);
  });

  it("uses the mapped account's code or name, as the target does", () => {
    const x = runJournalFile("xero", JOURNALS, OPTS, false);
    const q = runJournalFile("quickbooks", JOURNALS, OPTS, false);
    expect(x.ok && x.text).toContain("95010");
    expect(q.ok && q.text).toContain("Salaries expense");
    expect(q.ok && q.text).not.toContain("95010");
  });
});

describe("the guards", () => {
  it("refuses an empty set, an unbalanced journal and a bad line", () => {
    const t = targetOf("xero");
    expect(buildConnectorFile(t, [], OPTS)).toEqual({ ok: false,
      code: "CONN_EMPTY" });
    const off = j("PR-9", "2026-10-01", [["5010", 10n, 0n],
      ["2110", 0n, 9n]]);
    expect(buildConnectorFile(t, [off], OPTS)).toEqual({ ok: false,
      code: "CONN_UNBALANCED", journal: "PR-9" });
    const neg = j("PR-8", "2026-10-01", [["5010", -1n, 0n],
      ["2110", 0n, -1n]]);
    expect(buildConnectorFile(t, [neg], OPTS)).toMatchObject({
      code: "CONN_BAD_AMOUNT" });
  });

  it("names the accounts that have no target account", () => {
    const some = j("PR-7", "2026-10-01", [["7777", 10n, 0n],
      ["2110", 0n, 10n]]);
    expect(buildConnectorFile(targetOf("sap"), [some], OPTS)).toEqual({
      ok: false, code: "CONN_UNMAPPED", accounts: ["7777"] });
  });

  it("reads a written file back and finds a broken row", () => {
    const t = targetOf("quickbooks");
    const r = runJournalFile("quickbooks", JOURNALS, OPTS, false);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const lines = r.text.split("\r\n");
    lines[2] = lines[2]!.replace("3000.50", "3000.5");
    const cut = checkJournalText(t, lines.join("\r\n"));
    expect(cut.ok).toBe(false);
    expect(cut.problems.map((p) => p.code)).toContain("bad-amount");
    const short = checkJournalText(t, "a,b\r\n1,2\r\n");
    expect(short.problems.map((p) => p.code)).toContain("wrong-header");
    expect(checkJournalText(t, "").problems[0]!.code)
      .toBe("empty-file");
  });

  it("is whole fils with no floating point", () => {
    expect(filsOf("0.07")).toBe(7n);
    expect(filsOf("-12.30")).toBe(-1230n);
    expect(filsOf("12.3")).toBeNull();
    expect(filsOf("1e3")).toBeNull();
    expect(decimalOf(1534617n)).toBe("15346.17");
    const big = j("PR-5", "2026-10-01", [["5010", 9007199254740993n, 0n],
      ["2110", 0n, 9007199254740993n]]);
    const r = runJournalFile("xero", [big], OPTS, false);
    expect(r.ok && r.text).toContain("90071992547409.93");
  });

  it("ties to the generic export's own totals", () => {
    const r = runJournalFile("oracle", JOURNALS, OPTS, false);
    expect(r.ok && r.debit === r.credit).toBe(true);
    const csv = writeCsv({ lead: [], header: ["a"], rows: [["=1"]] },
      { bom: false });
    expect(csv).toContain("'=1");
  });
});

describe("supplier and customer import", () => {
  const kinds: PartyKind[] = ["supplier", "customer"];
  const cases = IDS.flatMap((id) => kinds.map((k) => [id, k] as const));

  it.each(cases)("%s %s: the sample file reads clean", (id, kind) => {
    const layout = targetOf(id)[kind];
    const table = partyTable(layout, sampleParties(kind));
    const text = writeCsv(table, { bom: false });
    const r = readParties(layout, text);
    expect(r.problems).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.parties).toHaveLength(3);
    expect(r.parties[0]!.phone).toBe(sampleParties(kind)[0]!.phone);
    expect(r.parties[0]!.name).toBe(sampleParties(kind)[0]!.name);
  });

  it.each(cases)("%s %s: the faulty file lists row-level problems",
    (id, kind) => {
      const layout = targetOf(id)[kind];
      const text = writeCsv(partyTable(layout, faultyParties(kind)),
        { bom: false });
      const r = readParties(layout, text);
      expect(r.ok).toBe(false);
      const by = r.problems.map((p) => `${p.row}:${p.code}`);
      expect(by).toContain("3:bad-email");
      expect(by).toContain("4:duplicate-code");
      expect(by).toContain("5:empty-name");
      expect(r.parties).toHaveLength(1);
    });

  it("refuses another target's layout, with the header as the reason",
    () => {
      const xero = writeCsv(partyTable(targetOf("xero").supplier,
        sampleParties("supplier")), { bom: false });
      const r = readParties(targetOf("tally").supplier, xero);
      expect(r.ok).toBe(false);
      expect(r.problems[0]!.code).toBe("wrong-header");
      expect(r.problems[0]!.row).toBe(1);
    });

  it("refuses a name that starts like a formula, and a short row", () => {
    const layout = targetOf("zoho").customer;
    const head = layout.header.join(",");
    const text = `${head}\r\n=HYPERLINK("x"),customer,a@b.co,` +
      `+971 4 555 0100,C1,AED,30\r\nonly,two\r\n` +
      `Fine Co,vendor,a@b.co,,C2,AED,30\r\n`;
    const r = readParties(layout, text);
    const by = r.problems.map((p) => `${p.row}:${p.code}`);
    expect(by).toContain("2:unsafe-text");
    expect(by).toContain("3:wrong-columns");
    expect(by).toContain("4:wrong-constant");
    expect(readParties(layout, "").problems[0]!.code).toBe("empty-file");
  });

  it("reads a quoted comma and a text-guarded phone back as typed", () => {
    const layout = targetOf("dynamics").supplier;
    const rows = [{ ...sampleParties("supplier")[0]!,
      name: "Dune, Stationery" }];
    const text = writeCsv(partyTable(layout, rows), { bom: true });
    expect(text).toContain("'+971");
    const r = readParties(layout, text);
    expect(r.ok).toBe(true);
    expect(r.parties[0]!.name).toBe("Dune, Stationery");
    expect(r.parties[0]!.phone).toBe("+971 4 555 0101");
  });
});
