import { describe, expect, it } from "vitest";
import { DEFAULT_LAYOUT, fils } from "@payroll/engine";
import {
  NO_RULE,
  runChannel,
  salarySent,
  sentBatch,
  type ChanRule,
} from "../../src/bankchan/match";
import {
  returnedRows,
  returnInput,
  rowsOf,
  stageOf,
  totalsOf,
} from "../../src/bankchan/status/model";
import { BANKCHAN_INITIAL, directOn, reduceBankChan }
  from "../../src/bankchan/state";
import { whyNotInput } from "../../src/otherpay/model";

/**
 * The bank channel status page's figures (fictional data, Zarqan Demo
 * Bank). Every sent line is matched, rejected or missing; every unexpected
 * result line is listed; the rows add up to the batch total.
 */
const DATE = "2026-10-27";
const records = [
  { line: 1, name: "Layla Demo", account: "AE07 0331 2345 6789 0123 456",
    total: fils(100000n) },
  { line: 2, name: "Omar Demo", account: "AE07 0331 2345 6789 0123 457",
    total: fils(250050n) },
  { line: 3, name: "Noor Demo", account: "AE07 0331 2345 6789 0123 458",
    total: fils(70025n) },
  { line: 4, name: "Sami Demo", account: "AE07 0331 2345 6789 0123 459",
    total: fils(99999n) },
];
const sent = salarySent(records);
const sum = (xs: readonly bigint[]) => xs.reduce((a, b) => a + b, 0n);
const SENT_TOTAL = sum(records.map((r) => r.total));

function channel(rule: ChanRule) {
  return runChannel(sent, sentBatch("salary", "SAL", DEFAULT_LAYOUT, sent),
    DATE, rule);
}

describe("matching keeps every line", () => {
  it("lists every sent line and every unexpected result line", () => {
    const r = channel({ ...NO_RULE, rejectLines: [2], dropLines: [3],
      extra: true });
    expect(r).not.toBeNull();
    const { counts } = r!.report;
    expect(counts.matched + counts.rejected + counts.missing).toBe(
      sent.length);
    expect(counts.rejected).toBe(1);
    expect(counts.missing).toBe(1);
    expect(counts.unexpected).toBe(1);
    const rows = rowsOf(sent, r);
    expect(rows.length).toBe(sent.length + counts.unexpected);
    expect(rows.filter((x) => x.line !== null).map((x) => x.line))
      .toEqual([1, 2, 3, 4]);
    expect(rows.some((x) => x.state === "unexpected" && x.line === null))
      .toBe(true);
  });

  it("an unexpected line is listed and not added to the batch total",
    () => {
      const r = channel({ ...NO_RULE, extra: true });
      const t = totalsOf(rowsOf(sent, r));
      expect(t.sent).toBe(fils(SENT_TOTAL));
      expect(t.review > 0n).toBe(true);
      expect(t.matched + t.returned).toBe(t.sent);
    });
});

describe("status rows sum to the batch total", () => {
  it("matched plus returned equals the sent total", () => {
    const r = channel({ ...NO_RULE, rejectLines: [2], dropLines: [3] });
    const t = totalsOf(rowsOf(sent, r));
    expect(t.sent).toBe(fils(SENT_TOTAL));
    expect(t.matched + t.returned).toBe(fils(SENT_TOTAL));
    expect(t.review).toBe(fils(0n));
  });

  it("before the result is read every line waits and the total holds",
    () => {
      const t = totalsOf(rowsOf(sent, null));
      expect(t.sent).toBe(fils(SENT_TOTAL));
      expect(t.matched).toBe(fils(0n));
      expect(t.returned).toBe(fils(0n));
    });
});

describe("stage", () => {
  it("moves from drafted to sent to matched or returned", () => {
    expect(stageOf(false, false, null)).toBe("drafted");
    expect(stageOf(true, false, null)).toBe("sent");
    expect(stageOf(true, true, channel(NO_RULE))).toBe("matched");
    expect(stageOf(true, true, channel({ ...NO_RULE, rejectLines: [1] })))
      .toBe("returned");
  });
});

describe("returns go to the existing rectification rule", () => {
  it("each returned salary line is a rectification the rule accepts",
    () => {
      const r = channel({ ...NO_RULE, rejectLines: [2] });
      const back = returnedRows(rowsOf(sent, r));
      expect(back.map((x) => x.line)).toEqual([2]);
      const rejected = back.map((x) => ({ line: x.line!,
        fils: Number(x.fils) }));
      for (const row of back) {
        const input = returnInput(row, "2026-10", "emp-002");
        expect(input.type).toBe("rectification");
        expect(input.rect).toBe("rejected-line");
        expect(whyNotInput(input, rejected, [], "new", true)).toBeNull();
      }
    });
});

describe("Direct bank payment", () => {
  const host = (direct?: boolean) => ({ role: "hr", readOnly: false,
    seatGrants: [], payables: {}, bankChan: direct === undefined
      ? BANKCHAN_INITIAL : { ...BANKCHAN_INITIAL, direct } });

  it("is off by default", () => {
    expect(directOn(BANKCHAN_INITIAL)).toBe(false);
  });

  it("HR can switch it on, and the IT seat cannot", () => {
    const on = reduceBankChan(host() as never, { type: "bc-direct",
      value: true, by: "hr", on: DATE });
    expect(directOn((on as unknown as { bankChan: never }).bankChan))
      .toBe(true);
    const it = reduceBankChan({ ...host(), role: "it" } as never,
      { type: "bc-direct", value: true, by: "it", on: DATE });
    expect(directOn((it as unknown as { bankChan: never }).bankChan))
      .toBe(false);
  });
});
