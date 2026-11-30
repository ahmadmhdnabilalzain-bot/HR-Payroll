import { describe, expect, it } from "vitest";
import {
  CLOSE_STEPS,
  CLOSE_STEP_IDS,
  closeChecklist,
  closeOpeningDiffs,
  closeOpeningTrial,
  closeReady,
  closeRollOpening,
  closeWhyNotTick,
  type CloseEvidence,
  type CloseStepId,
  type CloseTbLine,
  type CloseTick,
} from "../src/books";

const ev = (v: CloseEvidence): Record<CloseStepId, CloseEvidence> =>
  Object.fromEntries(CLOSE_STEP_IDS.map((s) => [s, v])) as
    Record<CloseStepId, CloseEvidence>;
const tick = (): CloseTick => ({ by: "a", on: "2026-11-30" });
const ticks = (ids: readonly CloseStepId[]) =>
  Object.fromEntries(ids.map((i) => [i, tick()]));
const list = (e: Record<CloseStepId, CloseEvidence>,
  done: readonly CloseStepId[]) => closeChecklist({ period: "2026-10",
  evidence: e, ticks: ticks(done) });

describe("close checklist order", () => {
  it("lists the eight steps with an owner each, integrity last", () => {
    expect(CLOSE_STEPS.map((s) => s.id)).toEqual([...CLOSE_STEP_IDS]);
    expect(CLOSE_STEP_IDS[CLOSE_STEP_IDS.length - 1]).toBe("integrity");
    expect(new Set(CLOSE_STEPS.map((s) => s.owner)))
      .toEqual(new Set(["hr", "gm", "finance"]));
  });

  it("refuses a step ticked before the ones it needs", () => {
    const c = list(ev("manual"), []);
    expect(closeWhyNotTick(c, "pay-file", true)).toBe("close.order");
    expect(closeWhyNotTick(c, "statement", true)).toBe("close.order");
    expect(closeWhyNotTick(c, "integrity", true)).toBe("close.order");
    expect(closeWhyNotTick(c, "pay-run", true)).toBeNull();
    expect(closeWhyNotTick(c, "bills", true)).toBeNull();
  });

  it("allows the order's own freedom: bills and recurring come early", () => {
    const c = list(ev("manual"), ["bills", "recurring"]);
    expect(closeWhyNotTick(c, "journals", true)).toBeNull();
    expect(closeWhyNotTick(c, "accruals", true)).toBe("close.order");
  });

  it("refuses a step the books do not show, or contradict", () => {
    const e = { ...ev("manual"), "pay-run": "unmet" as const,
      statement: "problem" as const };
    const c = list(e, ["pay-run"]);
    expect(closeWhyNotTick(list(e, []), "pay-run", true))
      .toBe("close.evidence");
    expect(closeWhyNotTick(c, "statement", true)).toBe("close.problem");
  });

  it("will not take back a step a later step relies on", () => {
    const c = list(ev("manual"), ["pay-run", "pay-file"]);
    expect(closeWhyNotTick(c, "pay-run", false)).toBe("close.dependents");
    expect(closeWhyNotTick(c, "pay-file", false)).toBeNull();
    expect(closeWhyNotTick(c, "pay-file", true)).toBe("close.already");
    expect(closeWhyNotTick(c, "bills", false)).toBe("close.not-ticked");
  });
});

describe("close readiness", () => {
  it("is ready only when every step is done and none blocked", () => {
    expect(closeReady(list(ev("manual"), [...CLOSE_STEP_IDS]))).toBe(true);
    expect(closeReady(list(ev("manual"), ["pay-run"]))).toBe(false);
    const blocked = list({ ...ev("manual"), integrity: "problem" },
      [...CLOSE_STEP_IDS]);
    expect(blocked.steps.find((s) => s.id === "integrity")?.status)
      .toBe("blocked");
    expect(blocked.ready).toBe(false);
  });

  it("marks done, waiting and blocked", () => {
    const c = list({ ...ev("manual"), statement: "problem" }, ["pay-run"]);
    const st = (i: CloseStepId) => c.steps.find((s) => s.id === i)?.status;
    expect([st("pay-run"), st("pay-file"), st("statement")])
      .toEqual(["done", "waiting", "blocked"]);
  });
});

const line = (code: string, type: CloseTbLine["type"], closing: bigint)
  : CloseTbLine => ({ code, type, closing });
const TB: CloseTbLine[] = [
  line("1010", "asset", 5_000_00n), line("2110", "liability", -1_200_00n),
  line("3010", "equity", -2_000_00n), line("4010", "income", -3_000_00n),
  line("5010", "expense", 1_200_00n)];

describe("opening balance roll", () => {
  it("carries balance-sheet accounts and resets income and expense", () => {
    const r = closeRollOpening("2026-10", TB);
    expect(r.to).toBe("2026-11");
    expect(r.opening.map((l) => l.code)).toEqual(["1010", "2110", "3010"]);
    expect(r.reset).toEqual(["4010", "5010"]);
    expect(r.resultCarry).toBe(1_800_00n);
    expect(r.closingBalanced).toBe(true);
  });

  it("makes an opening that balances with the result carried", () => {
    const r = closeRollOpening("2026-12", TB);
    expect(r.to).toBe("2027-01");
    const t = closeOpeningTrial(r);
    expect(t).toEqual({ debit: 5_000_00n, credit: 5_000_00n,
      balanced: true });
    expect(r.openingBalanced).toBe(true);
  });

  it("carries a loss as a debit", () => {
    const loss = [line("1010", "asset", 100n), line("3010", "equity",
      -500n), line("5010", "expense", 400n)];
    const r = closeRollOpening("2026-10", loss);
    expect(r.resultCarry).toBe(-400n);
    expect(closeOpeningTrial(r).balanced).toBe(true);
  });

  it("flags a closing that does not balance", () => {
    const r = closeRollOpening("2026-10", [line("1010", "asset", 10n)]);
    expect(r.closingBalanced).toBe(false);
    expect(r.openingBalanced).toBe(false);
  });

  it("equals the statements' opening, and names any difference", () => {
    const r = closeRollOpening("2026-10", TB);
    const same = new Map(r.opening.map((l) => [l.code, l.balance]));
    expect(closeOpeningDiffs(r, same)).toEqual([]);
    const off = new Map(same).set("1010", 1n);
    expect(closeOpeningDiffs(r, off)).toEqual([{ code: "1010",
      rolled: 5_000_00n, statement: 1n }]);
  });

  it("is the same every time", () => {
    expect(closeRollOpening("2026-10", TB))
      .toEqual(closeRollOpening("2026-10", [...TB].reverse()));
  });
});
