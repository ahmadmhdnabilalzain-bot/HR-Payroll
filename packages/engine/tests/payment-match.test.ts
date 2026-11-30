import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  DEMO_CODES,
  LAYOUTS,
  PaymentError,
  channelFor,
  demoBankResult,
  fils,
  layoutOf,
  matchResult,
  parsePayments,
  parseResult,
  renderPayments,
  renderResult,
  type BankResultLine,
  type PaymentDoc,
  type SentBatch,
  type SentLine,
} from "../src/index";

/**
 * Bank channel results (LEDGER 24cb follow-on): matching result lines
 * to the sent file by reference, account and amount in fils, the demo
 * layouts' render and parse, and the Demo channel's result lines.
 */
const ACCT = (n: number) => `AE07999000000000000${String(n).padStart(4,
  "0")}`;
const sent = (...f: number[]): SentLine[] => f.map((n, i) => ({
  line: i + 1, reference: `PB-0002-${String(i + 1).padStart(2, "0")}`,
  account: ACCT(i + 1), fils: fils(BigInt(n)) }));
const paid = (s: SentLine): BankResultLine => ({ reference: s.reference,
  account: s.account, fils: s.fils, state: "paid", code: "" });

describe("matchResult", () => {
  const s = sent(100, 250, 999);

  it("matches every line paid, in the sent order", () => {
    const r = matchResult(s, [...s].reverse().map(paid));
    expect(r.lines.map((l) => l.state)).toEqual(["matched", "matched",
      "matched"]);
    expect(r.lines.map((l) => l.at)).toEqual([2, 1, 0]);
    expect(r.complete).toBe(true);
    expect(r.sums.matched).toBe(1349n);
  });

  it("keeps a rejected line's code", () => {
    const r = matchResult(s, [paid(s[0]!), { ...paid(s[1]!),
      state: "rejected", code: "AC04" }, paid(s[2]!)]);
    expect(r.lines[1]).toMatchObject({ state: "rejected", code: "AC04" });
    expect(r.counts).toEqual({ matched: 2, rejected: 1, missing: 0,
      unexpected: 0 });
    expect(r.complete).toBe(true);
  });

  it("says missing for a line not in the result", () => {
    const r = matchResult(s, [paid(s[0]!), paid(s[2]!)]);
    expect(r.lines[1]).toMatchObject({ state: "missing", got: null,
      note: "" });
    expect(r.sums.missing).toBe(250n);
    expect(r.complete).toBe(false);
  });

  it("says unexpected for a line never sent", () => {
    const r = matchResult(s, [...s.map(paid), { reference: "ZZ-1",
      account: ACCT(9), fils: fils(5n), state: "paid", code: "" }]);
    expect(r.lines.at(-1)).toMatchObject({ state: "unexpected",
      sent: null, note: "" });
    expect(r.counts.unexpected).toBe(1);
    expect(r.sums.unexpected).toBe(5n);
  });

  it("an amount mismatch is missing plus unexpected, both noted", () => {
    const r = matchResult(s, [paid(s[0]!), { ...paid(s[1]!),
      fils: fils(251n) }, paid(s[2]!)]);
    expect(r.lines[1]).toMatchObject({ state: "missing",
      note: "amount-differs" });
    expect(r.lines[3]).toMatchObject({ state: "unexpected",
      note: "amount-differs" });
  });

  it("an account mismatch is noted as such", () => {
    const r = matchResult(s, [{ ...paid(s[0]!), account: ACCT(8) }]);
    expect(r.lines[0]!.note).toBe("account-differs");
  });

  it("a duplicate result line: the first matches, the second is extra",
    () => {
      const r = matchResult(s, [...s.map(paid), paid(s[1]!)]);
      expect(r.counts.matched).toBe(3);
      expect(r.lines[3]).toMatchObject({ state: "unexpected",
        note: "duplicate", at: 3 });
    });

  it("two identical sent lines each take one result line", () => {
    const twin = [s[0]!, { ...s[0]!, line: 2 }];
    const once = matchResult(twin, [paid(s[0]!)]);
    expect(once.lines.map((l) => l.state)).toEqual(["matched", "missing"]);
    const both = matchResult(twin, [paid(s[0]!), paid(s[0]!)]);
    expect(both.complete).toBe(true);
  });

  it("every sent line has one state and sums add up (property)", () => {
    fc.assert(fc.property(fc.array(fc.integer({ min: 0, max: 1e6 }),
      { maxLength: 12 }), fc.array(fc.nat({ max: 11 }), { maxLength: 6 }),
    (amts, drop) => {
      const l = sent(...amts);
      const got = l.filter((x) => !drop.includes(x.line)).map(paid);
      const r = matchResult(l, got);
      expect(r.lines.filter((x) => x.sent !== null)).toHaveLength(l.length);
      expect(r.counts.matched + r.counts.missing).toBe(l.length);
      const all = r.sums.matched + r.sums.missing;
      expect(all).toBe(l.reduce((a, x) => a + x.fils, 0n));
    }));
  });
});

const doc = (purpose: "salary" | "supplier"): PaymentDoc => ({ purpose,
  date: "2026-10-27", batchId: "PB-0002", lines: sent(1234550, 7, 0)
    .map((x, i) => ({ ...x, name: ["Gulf Paper, LLC", "Nadia | Co",
      "A very long supplier name that will not fit in thirty-five"][i]! })) });

describe("the layout registry", () => {
  it("has three demo layouts, none naming an institution", () => {
    expect(LAYOUTS.map((l) => l.name)).toEqual([
      "Demo layout A (fixed width)", "Demo layout B (comma separated)",
      "Demo layout C (pipe separated)"]);
    expect(JSON.stringify(LAYOUTS)).not.toMatch(/bank|wps|sif/i);
    expect(layoutOf("nope")).toBeUndefined();
  });

  it.each(LAYOUTS.map((l) => [l.id, l] as const))(
    "%s: renders deterministically and reads back", (_id, l) => {
      const text = renderPayments(l, doc("supplier"));
      expect(renderPayments(l, doc("supplier"))).toBe(text);
      const back = parsePayments(l, text, "supplier");
      expect(back.date).toBe("2026-10-27");
      expect(back.batchId).toBe("PB-0002");
      expect(back.lines.map((x) => [x.line, x.reference, x.account,
        x.fils])).toEqual(doc("supplier").lines.map((x) => [x.line,
        x.reference, x.account, x.fils]));
      // The separator never survives in a name.
      if (l.separator !== "") {
        expect(back.lines[1]!.name).not.toContain(l.separator);
      }
      const rows = text.trimEnd().split("\n");
      expect(rows).toHaveLength(5);
      expect(rows[0]!.startsWith("H")).toBe(true);
      expect(rows.at(-1)!.startsWith("T")).toBe(true);
    });

  it("fixed width rows are exactly as wide as the fields", () => {
    const l = layoutOf("demo-a")!;
    const rows = renderPayments(l, doc("salary")).trimEnd().split("\n");
    expect(rows[1]).toHaveLength(l.payment.reduce((a, f) => a + f.width,
      0));
    expect(rows[0]).toBe("H20261027PB-0002             000003");
  });

  it("writes the date and amount in the layout's format", () => {
    const b = renderPayments(layoutOf("demo-b")!, doc("supplier"));
    expect(b.split("\n")[0]).toBe("H,PB-0002,27/10/2026,3");
    expect(b).toContain(",12345.50,1");
    const c = renderPayments(layoutOf("demo-c")!, doc("supplier"));
    expect(c.split("\n")[0]).toBe("H|2026-10-27|3|PB-0002");
    expect(c.trimEnd().split("\n").at(-1)).toBe("T|3|12345.57");
  });

  it("refuses a key that does not fit, and a broken file", () => {
    const l = layoutOf("demo-b")!;
    const bad = { ...doc("supplier"), lines: [{ ...doc("supplier")
      .lines[0]!, reference: "A,B" }] };
    expect(() => renderPayments(l, bad)).toThrow(PaymentError);
    const text = renderPayments(l, doc("supplier"));
    expect(() => parsePayments(l, text.replace("T,12345.57",
      "T,12345.58"), "supplier")).toThrow(/footer total/);
    expect(() => parsePayments(l, text.replace("H,PB-0002,27/10/2026,3",
      "H,PB-0002,27/10/2026,4"), "supplier")).toThrow(/count/);
    expect(() => parsePayments(layoutOf("demo-a")!, text, "supplier"))
      .toThrow(PaymentError);
  });

  it.each(LAYOUTS.map((l) => [l.id, l] as const))(
    "%s: a result file reads back to the same lines", (_id, l) => {
      const got: BankResultLine[] = [paid(sent(5)[0]!), { ...paid(sent(5,
        9)[1]!), state: "rejected", code: "AC04" }];
      const text = renderResult(l, { date: "2026-10-28", batchId: "PB-0002",
        lines: got });
      expect(parseResult(l, text).lines).toEqual(got);
    });
});

describe("the Demo channel's result lines", () => {
  const batch: SentBatch = { purpose: "supplier", batchId: "PB-0002",
    layoutId: "demo-a", lines: sent(100, 200, 300, 400) };

  it("paid, rejected by rule, dropped and one extra", () => {
    const got = demoBankResult(batch, { rejectLines: [2], dropLines: [3],
      extra: true });
    const r = matchResult(batch.lines, got);
    expect(r.lines.map((l) => l.state)).toEqual(["matched", "rejected",
      "missing", "matched", "unexpected"]);
    expect(r.lines[1]!.code).toBe(DEMO_CODES.rule);
    expect(demoBankResult(batch, { rejectLines: [2], dropLines: [3],
      extra: true })).toEqual(got);
  });

  it("funds short: every line rejected with NO-FUNDS", () => {
    const r = matchResult(batch.lines, demoBankResult(batch,
      { fundsShort: true }));
    expect(r.lines.every((l) => l.code === DEMO_CODES.funds)).toBe(true);
  });

  it("the sandbox channel answers results; a person route has none",
    async () => {
      const sb = channelFor({ id: "sandbox", name: "", rejectLines: [1] });
      const got = await sb.results!("SBX-1", batch);
      expect(got[0]!.state).toBe("rejected");
      expect(channelFor({ id: "file-download", name: "" }).results)
        .toBeUndefined();
      await expect(channelFor({ id: "host-to-host", name: "" })
        .results!("R", batch)).rejects.toMatchObject({
        code: "NOT_CONNECTED" });
    });
});
