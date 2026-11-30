import { describe, expect, it } from "vitest";
import { DEMO_CODES, LAYOUTS } from "@payroll/engine";
import {
  batchSent,
  cleanRule,
  NO_RULE,
  parseLines,
  runChannel,
  salarySent,
  sentBatch,
} from "../../src/bankchan/match";
import {
  BANKCHAN_INITIAL,
  reduceBankChan,
  type BankChanAction,
} from "../../src/bankchan/state";
import { AR, EN } from "../../src/bankchan/words";
import { AREAS } from "../../src/bankchan/areas";
import { PAYABLES_INITIAL } from "../../src/payables/model";
import { batchOf, world } from "../../src/payables/world";
import {
  demoSendFor,
  matchedResultLines,
  MISSING_WHY,
  salaryChannel,
} from "../../src/payrun/flow/demo";

/**
 * The bank channel in the web demo: the sent lines of a salary file
 * and a supplier batch, the whole loop (layout written, result read
 * back, matched), the reducer's refusals and the words' parity.
 */
const records = [
  { line: 2, name: "Ahmed", account: "AE07 9990 0000 0000 0000 001",
    total: 1_234_550n },
  { line: 3, name: "Bina", account: "AE07 9990 0000 0000 0000 002",
    total: 700_000n },
  { line: 4, name: "Chen", account: "AE07 9990 0000 0000 0000 003",
    total: 99n }];
const known = records.map((r) => ({ line: r.line, name: r.name,
  fils: Number(r.total) }));
const DATE = "2026-10-27";

describe("sent lines", () => {
  it("the salary file: by its own line, account without spaces", () => {
    const s = salarySent(records);
    expect(s.map((l) => [l.line, l.reference, l.account])).toEqual([
      [2, "SAL-L0002", "AE079990000000000000001"],
      [3, "SAL-L0003", "AE079990000000000000002"],
      [4, "SAL-L0004", "AE079990000000000000003"]]);
    expect(s.reduce((a, l) => a + l.fils, 0n)).toBe(1_934_649n);
  });

  it("a supplier batch: one line per bill, numbered 1 to n", () => {
    const w = world(PAYABLES_INITIAL);
    const s = batchSent(w, batchOf(w, "batch-s2")!);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0]!.reference).toBe("PB-0002-01");
    expect(s[0]!.account).toMatch(/^AE\d{21}$/);
  });

  it("typed line numbers keep only lines that were sent", () => {
    expect(parseLines("2, 9 3 3 x", salarySent(records))).toEqual([2, 3]);
    expect(cleanRule({ rejectLines: [4, 4, 7], extra: true },
      records)).toEqual({ rejectLines: [4], dropLines: [], extra: true,
      fundsShort: false });
  });
});

describe("the whole loop, in every demo layout", () => {
  for (const l of LAYOUTS) {
    it(`${l.name}: rejected, missing and unexpected`, () => {
      const sent = salarySent(records);
      const r = runChannel(sent, sentBatch("salary", "SAL", l.id, sent),
        DATE, { ...NO_RULE, rejectLines: [3], dropLines: [4],
          extra: true })!;
      expect(r.report.lines.map((x) => x.state)).toEqual(["matched",
        "rejected", "missing", "unexpected"]);
      expect(r.report.lines[1]!.code).toBe(DEMO_CODES.rule);
      expect(r.fileRows).toBe(5);
      expect(r.resultRows).toBe(5);
    });
  }

  it("an unknown layout is refused, not guessed", () => {
    const sent = salarySent(records);
    expect(runChannel(sent, sentBatch("salary", "SAL", "nope", sent), DATE,
      NO_RULE)).toBeNull();
  });
});

describe("the pay run reads the matched result", () => {
  it("a send without a layout reads as before", () => {
    const d = demoSendFor(known, { rejectLines: [], fundsShort: false });
    expect(d.layout).toBeUndefined();
    expect(salaryChannel(records, d, DATE)).toBeNull();
  });

  it("rejected keeps its code; missing is never assumed paid", () => {
    const d = demoSendFor(known, { rejectLines: [2], fundsShort: false,
      layout: "demo-b", dropLines: [4], extra: false });
    const r = salaryChannel(records, d, DATE)!;
    const lines = matchedResultLines(known, r);
    expect(lines.map((x) => x.status)).toEqual(["rejected", "paid",
      "rejected"]);
    expect(lines[0]!.why).toMatch(/^DEMO-RULE: /);
    expect(lines[2]!.why).toBe(MISSING_WHY);
  });
});

describe("the reducer", () => {
  const base = { role: "hr", readOnly: false, seatGrants: [],
    payables: PAYABLES_INITIAL, bankChan: BANKCHAN_INITIAL };
  const send: BankChanAction = { type: "bc-send", batch: "batch-s2",
    layout: "demo-c", rule: { ...NO_RULE, rejectLines: [1, 99] },
    by: "hr-1", on: "2026-10-27T10:00:00+04:00" };

  it("sends a signed-off batch once, with a clean rule", () => {
    const s1 = reduceBankChan(base, send);
    expect(s1.bankChan.sends).toHaveLength(1);
    expect(s1.bankChan.sends[0]!.rule.rejectLines).toEqual([1]);
    expect(s1.bankChan.sends[0]!.ref).toMatch(/^SBX-[0-9A-F]{8}$/);
    expect(reduceBankChan(s1, send)).toBe(s1);
    const s2 = reduceBankChan(s1, { type: "bc-read", batch: "batch-s2",
      by: "hr-1", on: "x" });
    expect(s2.bankChan.sends[0]!.read).toEqual({ by: "hr-1", on: "x" });
    expect(reduceBankChan(s2, { type: "bc-read", batch: "batch-s2",
      by: "hr-1", on: "y" })).toBe(s2);
  });

  it("refuses a paid batch, an unknown layout, IT and read-only", () => {
    expect(reduceBankChan(base, { ...send, batch: "batch-s1" })).toBe(base);
    expect(reduceBankChan(base, { ...send, layout: "real-bank" }))
      .toBe(base);
    const it = { ...base, role: "it" };
    expect(reduceBankChan(it, send)).toBe(it);
    const ro = { ...base, role: "gm", readOnly: true };
    expect(reduceBankChan(ro, send)).toBe(ro);
    const unread = { ...base, role: "gm" };
    expect(reduceBankChan(unread, { type: "bc-read", batch: "batch-s2",
      by: "g", on: "x" })).toBe(unread);
  });
});

describe("words and nav", () => {
  it("Arabic has every key with the same placeholders", () => {
    const holes = (t: string) => [...t.matchAll(/\{(\w+)\}/g)]
      .map((m) => m[1]).sort();
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
    }
    const all = JSON.stringify([EN, AR]);
    expect(all).not.toMatch(/approved|معتمد|موافق/i);
    expect(JSON.stringify(EN)).toContain("Demo channel");
  });

  it("the page sits under Pay for HR and the GM; IT sees no pay", () => {
    expect(AREAS.map((a) => [a.id, a.section, a.label.en])).toEqual([
      ["bankchan.page", "pay", "Bank channel"]]);
    expect(AREAS[0]!.roles).not.toContain("it");
  });
});
