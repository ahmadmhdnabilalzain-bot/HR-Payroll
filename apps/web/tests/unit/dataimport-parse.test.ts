import { describe, expect, it } from "vitest";
import { dryRunBalances, totalsOf, BALANCE_COLUMNS }
  from "../../src/dataimport/balances";
import { cleanText, filsPlain, keyOf, normaliseIban, parseDate, parseDays,
  parseFils } from "../../src/dataimport/norm";
import { knownWith, balancesHeld, overlayPeople, type ImportBatch }
  from "../../src/dataimport/overlay";
import { dryRunPeople, knownFromDemo, PERSON_FIELDS, type DemoPerson }
  from "../../src/dataimport/people";
import { guessMapping, readTable } from "../../src/dataimport/table";
import { countExplain, totalExplain, batchExplain, heldExplain }
  from "../../src/dataimport/explain";
import { contractProblems } from "../../src/components/explain/types";
import { DI_INITIAL, reduceImport, type DataImportAction,
  type DataImportSlice } from "../../src/dataimport/state";

const TODAY = "2026-11-30";
const IBAN = "AE070331234567890123456";
const DEMO: DemoPerson[] = [
  { id: "emp-001", number: "ZDB-0001", nameEn: "Amal Test",
    nameAr: "أمل", joinedOn: "2020-01-15", department: "Finance",
    jobTitle: "Analyst" },
  { id: "emp-002", number: "ZDB-0002", nameEn: "Omar Test",
    nameAr: "عمر", joinedOn: "2021-03-01", department: "Sales",
    jobTitle: "Rep" }];

const people = (csv: string, over: Parameters<typeof knownWith>[1] = []) => {
  const table = readTable(csv);
  return dryRunPeople({ table, mapping: guessMapping(table.headers,
    PERSON_FIELDS), known: knownWith(DEMO, over), asOf: TODAY });
};
const HEAD = "Staff ID,Name,Name AR,Joined,Department\n";

describe("reading numbers, dates and text", () => {
  it("dates: real days only, day first, Arabic digits", () => {
    expect(parseDate("2026-03-09")).toBe("2026-03-09");
    expect(parseDate("09/03/2026")).toBe("2026-03-09");
    expect(parseDate("٠٩/٠٣/٢٠٢٦")).toBe("2026-03-09");
    expect(parseDate("2024-02-29")).toBe("2024-02-29");
    for (const bad of ["2026-02-30", "31/04/2026", "2025-02-29", "13/13/2026",
      "9/3/26", "yesterday", "", "2026-00-10"]) {
      expect(parseDate(bad)).toBeNull();
    }
  });
  it("amounts: whole fils, no floats, thousands commas only", () => {
    expect(parseFils("12,345.60")).toBe(1234560);
    expect(parseFils("AED 100")).toBe(10000);
    expect(parseFils("0.1")).toBe(10);
    expect(parseFils("١٢٣٫٥٠")).toBe(12350);
    for (const bad of ["-5", "1.234", "12,34", "abc", "", "1,2,3"]) {
      expect(parseFils(bad)).toBeNull();
    }
    expect(filsPlain(1234560)).toBe("12345.60");
  });
  it("days: hundredths up to 366", () => {
    expect(parseDays("12.5")).toBe(1250);
    expect(parseDays("366")).toBe(36600);
    expect(parseDays("367")).toBeNull();
    expect(parseDays("-1")).toBeNull();
  });
  it("text drops invisible marks and ids compare in upper case", () => {
    expect(cleanText("‏محمد‎  علي ")).toBe("محمد علي");
    expect(keyOf(" zdb-0001 ")).toBe("ZDB-0001");
  });
  it("an account number must pass its check", () => {
    expect(normaliseIban("ae07 0331 2345 6789 0123 456")).toBe(IBAN);
    expect(normaliseIban("AE07 0331 2345 6789 0123 457")).toBeNull();
    expect(normaliseIban("12345")).toBeNull();
  });
});

describe("reading the table", () => {
  it("quoted commas, doubled quotes, CRLF, blank rows, BOM", () => {
    const t = readTable("﻿Name,Note\r\n\"Doe, Jane\",\"say \"\"hi\"\"\"\r\n" +
      "\r\n,\r\nB,C\r\n");
    expect(t.headers).toEqual(["Name", "Note"]);
    expect(t.rows.map((r) => r.cells)).toEqual([["Doe, Jane",
      "say \"hi\""], ["B", "C"]]);
    expect(t.rows.map((r) => r.row)).toEqual([1, 2]);
  });
  it("empty, header only and too many rows are named", () => {
    expect(readTable("  ").problem).toBe("empty");
    expect(readTable("a,b\n").problem).toBe("no-rows");
    const big = "a\n" + "x\n".repeat(5001);
    expect(readTable(big).problem).toBe("too-many-rows");
  });
  it("headers are matched in English and Arabic, each column once", () => {
    const m = guessMapping(["الرقم الوظيفي", "الاسم بالعربية", "Name",
      "Name"], PERSON_FIELDS);
    expect(m["personId"]).toBe(0);
    expect(m["nameAr"]).toBe(1);
    expect(m["nameEn"]).toBe(2);
  });
});

describe("people dry run", () => {
  it("new, changed, unchanged and rejected, with reasons", () => {
    const r = people(HEAD +
      "ZDB-0100,Sara Ali,سارة علي,2026-10-01,Ops\n" +       // new
      "ZDB-0001,Amal Test,أمل,2020-01-15,Legal\n" +          // changed
      "ZDB-0002,Omar Test,عمر,2021-03-01,Sales\n" +          // unchanged
      ",No Id,,2026-01-01,Ops\n" +                            // no id
      "ZDB-0101,Bad Date,,31/02/2026,Ops\n" +                 // bad date
      "ZDB-0100,Again,,2026-10-01,Ops\n");                    // duplicate
    expect(r.problems).toEqual([]);
    expect(r.rows.map((x) => x.status)).toEqual(["new", "changed",
      "unchanged", "rejected", "rejected", "rejected"]);
    expect(r.counts).toEqual({ read: 6, new: 1, changed: 1, unchanged: 1,
      rejected: 3 });
    expect(r.rows[1]!.changed).toEqual(["department"]);
    expect(r.rows[3]!.reasons).toEqual([{ code: "missing-id",
      field: "personId" }]);
    expect(r.rows[4]!.reasons[0]).toEqual({ code: "bad-date",
      field: "joinedOn" });
    expect(r.rows[5]!.reasons[0]!.code).toBe("duplicate-in-file");
  });
  it("Arabic names are kept; a new person needs a name", () => {
    const r = people("id,name ar\nZDB-0200,محمد عبد الله\nZDB-0201,\n");
    expect(r.rows[0]!.status).toBe("new");
    expect(r.rows[0]!.values.nameAr).toBe("محمد عبد الله");
    expect(r.rows[1]!.reasons[0]!.code).toBe("missing-name");
  });
  it("quoted commas stay in one cell", () => {
    const r = people("id,name,job title\nZDB-0300,\"Khan, Bilal\"," +
      "\"Manager, Sales\"\n");
    expect(r.rows[0]!.status).toBe("rejected");
    // a comma is not a letter of a name: the row says so, not a shift
    expect(r.rows[0]!.reasons).toEqual([{ code: "bad-name",
      field: "nameEn" }]);
    const ok = people("id,name,job title\nZDB-0300,Bilal Khan," +
      "\"Manager, Sales\"\n");
    expect(ok.rows[0]!.values.jobTitle).toBe("Manager, Sales");
  });
  it("a blank cell never changes a field; the same person by id or number",
    () => {
      const r = people("id,name,department\nemp-001,,\nZDB-0001,,\n");
      expect(r.rows[0]!.status).toBe("unchanged");
      expect(r.rows[1]!.reasons[0]!.code).toBe("duplicate-in-file");
    });
  it("formula text, bad ids, odd cells and bad bank accounts", () => {
    const r = people("id,name,iban\n=cmd,Ann,\nZDB-0400,=SUM(A1),\n" +
      `ZDB-0401,Bob,${IBAN}\nZDB-0402,Cy,AE00BAD\nZ,Dee,\n`);
    expect(r.rows.map((x) => x.status)).toEqual(["rejected", "rejected",
      "new", "rejected", "rejected"]);
    expect(r.rows[2]!.changed).toContain("iban");
    expect(r.rows[3]!.reasons[0]!.code).toBe("bad-bank");
    // the reason never carries the account itself
    expect(JSON.stringify(r.rows[3]!.reasons)).not.toContain("BAD");
  });
  it("missing id column and missing name column stop the file", () => {
    expect(people("name\nA\n").problems).toEqual([{ code: "missing-column",
      field: "personId" }]);
    expect(people("id\nA1\n").problems).toEqual([{ code: "missing-column",
      field: "nameEn" }]);
    expect(people("").problems[0]).toEqual({ code: "empty" });
  });
  it("dates of birth and joining are checked against each other", () => {
    const r = people("id,name,dob,joined\n" +
      "ZDB-0500,A B,2020-01-01,2026-01-01\n" +
      "ZDB-0501,C D,1990-05-05,2027-06-01\n" +
      "ZDB-0502,E F,1990-05-05,2012-01-01\n");
    expect(r.rows.map((x) => x.status)).toEqual(["rejected", "rejected",
      "new"]);
  });
});

describe("opening balances dry run", () => {
  const held = new Map();
  const run = (csv: string, h = held, over: ImportBatch[] = []) => {
    const table = readTable(csv);
    return dryRunBalances({ table, mapping: guessMapping(table.headers,
      BALANCE_COLUMNS), known: knownWith(DEMO, over), held: h });
  };
  const HB = "id,ytd gross,ytd deductions,leave days,gratuity\n";
  it("validates against the people known and sums the totals", () => {
    const r = run(HB + "ZDB-0001,\"120,000.50\",5000,12.5,8000\n" +
      "emp-002,90000,1000,30,0\n" +
      "ZDB-9999,1,1,1,1\n" +
      "ZDB-0001,1,1,1,1\n" +
      "ZDB-0002,100,200,1,1\n" +
      "ZDB-0002,abc,1,1,1\n");
    expect(r.rows.map((x) => x.status)).toEqual(["new", "new",
      "rejected", "rejected", "rejected", "rejected"]);
    expect(r.rows[2]!.reasons[0]!.code).toBe("unknown-person");
    expect(r.rows[3]!.reasons[0]!.code).toBe("duplicate-in-file");
    expect(r.rows[4]!.reasons[0]!.code).toBe("duplicate-in-file");
    const t = totalsOf(r.rows);
    expect(t.ytdGross).toBe(12000050 + 9000000);
    expect(t.leaveDays).toBe(4250);
    expect(totalsOf(r.rows, "changed").ytdGross).toBe(0);
  });
  it("deductions over gross, negatives and gaps are rejected", () => {
    const r = run(HB + "ZDB-0001,100,200,1,1\nZDB-0002,-5,1,1,1\n");
    expect(r.rows[0]!.reasons[0]!.code).toBe("deductions-over-gross");
    expect(r.rows[1]!.reasons[0]!.code).toBe("bad-amount");
    const g = run(HB + "ZDB-0001,100,,1,1\n");
    expect(g.rows[0]!.reasons[0]).toEqual({ code: "missing-value",
      field: "ytdDeductions" });
  });
  it("a person from an earlier people batch is known", () => {
    const b = batch(1, "people", { people: [{ key: "ZDB-0100",
      id: "ZDB-0100", status: "new", values: { nameEn: "Sara Ali" } }] });
    expect(run(HB + "ZDB-0100,10,1,1,1\n", held, [b]).rows[0]!.status)
      .toBe("new");
    // rolled back: not known any more
    const gone = { ...b, status: "rolled-back" as const };
    expect(run(HB + "ZDB-0100,10,1,1,1\n", held, [gone]).rows[0]!.reasons[0]!
      .code).toBe("unknown-person");
  });
  it("changed and unchanged against what is held", () => {
    const h = new Map([["EMP-001", { ytdGross: 10000, ytdDeductions: 100,
      leaveDays: 100, gratuity: 100 }]]);
    const r = run(HB + "ZDB-0001,100,1,1,1\nZDB-0002,100,1,1,1\n", h);
    expect(r.rows[0]!.status).toBe("unchanged");
    const r2 = run(HB + "ZDB-0001,100,2,1,1\n", h);
    expect(r2.rows[0]!.status).toBe("changed");
    expect(r2.rows[0]!.changed).toEqual(["ytdDeductions"]);
  });
  it("missing columns stop the file", () => {
    const r = run("id,ytd gross\nZDB-0001,5\n");
    expect(r.problems.map((x) => x.code)).toEqual(["missing-column",
      "missing-column", "missing-column"]);
  });
});

function batch(no: number, kind: "people" | "balances",
  over: Partial<ImportBatch> = {}): ImportBatch {
  return { no, key: `k${no}`, kind, by: "emp-hr", on: TODAY, fileName: "f",
    nameHash: "n", contentHash: "c", asOf: null, counts: { read: 1, new: 1,
      changed: 0, unchanged: 0, rejected: 0 }, people: [], balances: [],
    status: "live", rollback: null, history: [], ...over };
}

const commit = (s: DataImportSlice, k: string, rows: {
  people?: ImportBatch["people"]; balances?: ImportBatch["balances"] },
kind: "people" | "balances" = "people", role: "hr" | "gm" = "hr") =>
  reduceImport(s, { type: "di-commit", key: k, kind, by: "emp-hr", role,
    on: TODAY, fileName: "f.csv", nameHash: "n", contentHash: "c",
    asOf: null, counts: { read: 1, new: 1, changed: 0, unchanged: 0,
      rejected: 0 }, people: rows.people ?? [],
    balances: rows.balances ?? [] });
const P1 = { key: "ZDB-0100", id: "ZDB-0100", status: "new" as const,
  values: { nameEn: "Sara Ali", department: "Ops" } };
const send = (s: DataImportSlice, a: DataImportAction) =>
  reduceImport(s, a);

describe("batches, overlay and roll back", () => {
  it("rollback leaves the overlay equal to before the commit", () => {
    const s0 = commit(DI_INITIAL, "a", { people: [P1] });
    const before = overlayPeople(DEMO, s0.diBatches);
    const s1 = commit(s0, "b", { people: [{ ...P1, key: "ZDB-0101",
      id: "ZDB-0101", values: { nameEn: "Tom" } }, { key: "EMP-001",
      id: "ZDB-0001", status: "changed",
      values: { department: "Legal" } }] });
    expect(overlayPeople(DEMO, s1.diBatches)).toHaveLength(3);
    expect(knownWith(DEMO, s1.diBatches).get("EMP-001")!.fields.department)
      .toBe("Legal");
    const s2 = send(s1, { type: "di-rollback", no: 2, reason: "wrong file",
      by: "emp-hr", role: "hr", on: TODAY });
    expect(s2.diBatches[1]!.status).toBe("rolled-back");
    expect(overlayPeople(DEMO, s2.diBatches)).toEqual(before);
    // the company file's value is back
    expect(knownWith(DEMO, s2.diBatches).get("EMP-001")!.fields.department)
      .toBe("Finance");
    // nothing deleted from history
    expect(s2.diBatches).toHaveLength(2);
    expect(s2.diBatches[1]!.people).toHaveLength(2);
    expect(s2.diBatches[1]!.history.map((h) => h.what)).toEqual([
      "committed", "rollback-requested", "rolled-back"]);
  });
  it("balances: the later standing batch wins, rollback restores", () => {
    const row = (n: number) => ({ key: "EMP-001", id: "ZDB-0001",
      status: "new" as const, values: { ytdGross: n, ytdDeductions: 0,
        leaveDays: 0, gratuity: 0 } });
    let s = commit(DI_INITIAL, "a", { balances: [row(100)] }, "balances");
    s = commit(s, "b", { balances: [row(200)] }, "balances");
    expect(balancesHeld(s.diBatches).get("EMP-001")!.ytdGross).toBe(200);
    s = send(s, { type: "di-rollback", no: 2, reason: "oops", by: "x",
      role: "hr", on: TODAY });
    expect(balancesHeld(s.diBatches).get("EMP-001")!.ytdGross).toBe(100);
  });
  it("commit is idempotent, numbered, HR only and needs rows", () => {
    const s = commit(DI_INITIAL, "a", { people: [P1] });
    expect(commit(s, "a", { people: [P1] })).toBe(s);
    expect(commit(s, "b", { people: [P1] }).diBatches.map((b) => b.no))
      .toEqual([1, 2]);
    expect(commit(DI_INITIAL, "a", { people: [P1] }, "people", "gm"))
      .toBe(DI_INITIAL);
    expect(reduceImport(DI_INITIAL, { type: "di-commit", key: "z",
      kind: "people", by: "x", role: "hr", on: TODAY, fileName: "f",
      nameHash: "n", contentHash: "c", asOf: null, counts: { read: 2,
        new: 0, changed: 0, unchanged: 1, rejected: 1 }, people: [],
      balances: [] })).toBe(DI_INITIAL);
  });
  it("default: HR alone rolls back; a short reason or a second go is " +
    "ignored", () => {
    const s = commit(DI_INITIAL, "a", { people: [P1] });
    const ask = (r: string, role: "hr" | "gm" = "hr") =>
      send(s, { type: "di-rollback", no: 1, reason: r, by: "x", role,
        on: TODAY });
    expect(ask("ab")).toBe(s);
    expect(ask("fine reason", "gm")).toBe(s);
    const done = ask("fine reason");
    expect(done.diBatches[0]!.status).toBe("rolled-back");
    expect(send(done, { type: "di-rollback", no: 1, reason: "again",
      by: "x", role: "hr", on: TODAY })).toBe(done);
    expect(send(done, { type: "di-rollback", no: 9, reason: "none",
      by: "x", role: "hr", on: TODAY })).toBe(done);
  });
  it("with the setting on: HR asks, the GM signs; withdraw undoes", () => {
    let s = send(DI_INITIAL, { type: "di-settings",
      rollbackNeedsGm: true, by: "x", role: "hr", on: TODAY });
    s = commit(s, "a", { people: [P1] });
    const asked = send(s, { type: "di-rollback", no: 1, reason: "bad file",
      by: "hr", role: "hr", on: TODAY });
    expect(asked.diBatches[0]!.status).toBe("pending");
    // still in the overlay while it waits
    expect(overlayPeople(DEMO, asked.diBatches)).toHaveLength(1);
    expect(send(asked, { type: "di-rollback-sign", no: 1, by: "hr",
      role: "hr", on: TODAY })).toBe(asked);
    const back = send(asked, { type: "di-rollback-cancel", no: 1,
      by: "gm", role: "gm", on: TODAY });
    expect(back.diBatches[0]!.status).toBe("live");
    expect(back.diBatches[0]!.rollback).toBeNull();
    expect(overlayPeople(DEMO, back.diBatches))
      .toEqual(overlayPeople(DEMO, s.diBatches));
    const signed = send(asked, { type: "di-rollback-sign", no: 1,
      by: "gm", role: "gm", on: TODAY });
    expect(signed.diBatches[0]!.status).toBe("rolled-back");
    expect(signed.diBatches[0]!.rollback!.signedBy).toBe("gm");
    expect(overlayPeople(DEMO, signed.diBatches)).toEqual([]);
    expect(send(signed, { type: "di-rollback-sign", no: 1, by: "gm",
      role: "gm", on: TODAY })).toBe(signed);
  });
  it("settings are versioned and idempotent", () => {
    const a = send(DI_INITIAL, { type: "di-settings", rollbackNeedsGm: false,
      by: "x", role: "gm", on: TODAY });
    expect(a.diSettings.version).toBe(1);
    expect(send(a, { type: "di-settings", rollbackNeedsGm: false, by: "x",
      role: "gm", on: TODAY })).toBe(a);
    expect(send(a, { type: "di-settings", rollbackNeedsGm: true, by: "x",
      role: "hr", on: TODAY }).diSettings.version).toBe(2);
    expect(send(a, { type: "di-settings", rollbackNeedsGm: true, by: "x",
      role: "manager", on: TODAY })).toBe(a);
  });
  it("dry runs are logged, bounded, and write no batch", () => {
    let s = DI_INITIAL;
    for (let i = 0; i < 35; i++) {
      s = send(s, { type: "di-dryrun", kind: "people", by: "x",
        role: "hr", on: TODAY, nameHash: "n", counts: { read: 1, new: 1,
          changed: 0, unchanged: 0, rejected: 0 } });
    }
    expect(s.diRuns).toHaveLength(30);
    expect(s.diRunSeq).toBe(35);
    expect(s.diBatches).toEqual([]);
  });
});

describe("explain drawers pass the shared contract", () => {
  const r = people(HEAD + "ZDB-0100,Sara Ali,,2026-10-01,Ops\n" +
    "ZDB-0001,Amal Test,,,Legal\n,x,,,\n");
  it("each count's sum checks out", () => {
    for (const k of ["new", "changed", "unchanged", "rejected"] as const) {
      const e = countExplain("en", "people", k, r.counts, r.rows, "f.csv");
      expect(contractProblems(e)).toEqual([]);
      expect(e.result.value).toMatchObject({ n: r.counts[k] });
      expect(contractProblems(countExplain("ar", "people", k, r.counts,
        r.rows, "f.csv"))).toEqual([]);
    }
  });
  it("balance totals add up and name the rejected rows", () => {
    const table = readTable("id,gross,deductions,leave,gratuity\n" +
      "ZDB-0001,100,1,1,1\nZDB-0002,200,1,1,1\nnope,1,1,1,1\n");
    const b = dryRunBalances({ table, mapping: guessMapping(table.headers,
      BALANCE_COLUMNS), known: knownWith(DEMO, []), held: new Map() });
    for (const f of ["ytdGross", "ytdDeductions", "leaveDays",
      "gratuity"] as const) {
      const e = totalExplain("en", f, b.rows, "f.csv");
      expect(contractProblems(e)).toEqual([]);
      expect(e.notComputed[0]).toContain("1 rejected");
    }
    expect(totalExplain("en", "ytdGross", b.rows, "f").result.value)
      .toMatchObject({ fils: 30000n });
  });
  it("overview figures check out", () => {
    const bs = [batch(1, "people"), batch(2, "people",
      { status: "rolled-back" })];
    expect(contractProblems(batchExplain("en", "live", bs))).toEqual([]);
    expect(contractProblems(batchExplain("en", "rolled", bs))).toEqual([]);
    expect(contractProblems(heldExplain("en", "people",
      [{ no: 1, n: 3 }, { no: 3, n: 2 }], 4))).toEqual([]);
    expect(contractProblems(heldExplain("en", "balances", [], 0)))
      .toEqual([]);
  });
});

describe("demo people index", () => {
  it("is reachable by id and by staff number", () => {
    const k = knownFromDemo(DEMO);
    expect(k.get("EMP-001")).toBe(k.get("ZDB-0001"));
  });
});
