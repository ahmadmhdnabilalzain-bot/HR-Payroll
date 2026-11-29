import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import {
  GEX_INITIAL,
  OUR_CODES,
  chartOf,
  dryRun,
  exportedOn,
  mapOf,
  waitingChanges,
  type Change,
  type GexDraftEvent,
  type GexEvent,
} from "../../src/gexport/model";
import { reduceGex, whyNot } from "../../src/gexport/state";

const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const gm = d.people.personas().gmId;

const on = "2026-10-27";
const ask = (by: string, change: Change,
  reason = "the accountant asked"): GexDraftEvent =>
  ({ kind: "ask", by, on, change, reason });
const decide = (by: string, of: number, verdict: "sign" | "decline",
  note = ""): GexDraftEvent => ({ kind: "decide", by, on, of, verdict,
  note });

const put = (log: GexEvent[], e: GexDraftEvent): GexEvent[] => {
  expect(whyNot(log, e)).toBeNull();
  return [...log, { ...e, seq: log.length + 1 } as GexEvent];
};

const pay = { kind: "map" as const, ours: "5010",
  client: { code: "4010", name: "Salaries expense" } };

describe("the account mapping: a reason, and a second person", () => {
  it("needs a reason, and the same person cannot sign", () => {
    expect(whyNot([], ask(hr, pay, "ok"))).toBe("need-reason");
    const log = put([], ask(hr, pay));
    expect(whyNot(log, decide(hr, 1, "sign"))).toBe("same-person");
    expect(whyNot(log, decide(gm, 1, "decline", "no")))
      .toBe("need-decline-reason");
    expect(whyNot(log, decide(gm, 1, "sign"))).toBeNull();
  });

  it("changes nothing until it is signed off", () => {
    let log = put([], ask(hr, pay));
    expect(mapOf(log).size).toBe(0);
    expect(waitingChanges(log)).toHaveLength(1);
    log = put(log, decide(gm, 1, "sign"));
    expect(mapOf(log).get("5010")).toEqual(pay.client);
    expect(waitingChanges(log)).toHaveLength(0);
    expect(whyNot(log, decide(gm, 1, "sign"))).toBe("already-decided");
  });

  it("a declined change leaves the mapping as it was", () => {
    let log = put([], ask(hr, pay));
    log = put(log, decide(gm, 1, "decline", "wrong account"));
    expect(mapOf(log).size).toBe(0);
  });

  it("one change at a time for one account, and an unchanged row is no change",
    () => {
      let log = put([], ask(hr, pay));
      expect(whyNot(log, ask(hr, pay))).toBe("already-waiting");
      log = put(log, decide(gm, 1, "sign"));
      expect(whyNot(log, ask(hr, pay))).toBe("no-change");
      expect(whyNot(log, ask(hr, { kind: "map", ours: "5010",
        client: null }))).toBeNull();
      expect(whyNot([], ask(hr, { kind: "map", ours: "5010",
        client: null }))).toBe("no-change");
    });

  it("removes a mapped account once signed", () => {
    let log = put([], ask(hr, pay));
    log = put(log, decide(gm, 1, "sign"));
    log = put(log, ask(hr, { kind: "map", ours: "5010", client: null }));
    log = put(log, decide(gm, 3, "sign"));
    expect(mapOf(log).has("5010")).toBe(false);
  });

  it("only our own accounts may be mapped, and no formula text", () => {
    expect(whyNot([], ask(hr, { kind: "map", ours: "9999",
      client: pay.client }))).toBe("unknown-account");
    expect(whyNot([], ask(hr, { kind: "map", ours: "5010",
      client: { code: "=1", name: "x" } }))).toBe("unsafe-text");
    expect(whyNot([], ask(hr, { kind: "map", ours: "5010",
      client: { code: "-4", name: "x" } }))).toBe("unsafe-text");
    expect(whyNot([], ask(hr, { kind: "map", ours: "5010",
      client: { code: "4", name: "" } }))).toBe("empty-client");
  });

  it("with a chart in force, a mapping must be a pair from it", () => {
    let log = put([], ask(hr, { kind: "chart", accounts: [
      { code: "4010", name: "Salaries expense" }] }));
    log = put(log, decide(gm, 1, "sign"));
    expect(chartOf(log)).toHaveLength(1);
    expect(whyNot(log, ask(hr, { kind: "map", ours: "5010", client:
      { code: "4010", name: "Other name" } }))).toBe("not-in-chart");
    expect(whyNot(log, ask(hr, pay))).toBeNull();
  });

  it("a chart is read with the dry run's own rules", () => {
    const bad = dryRun([["400", "A"], ["400", "B"]]);
    expect(bad.ok).toBe(false);
    expect(whyNot([], ask(hr, { kind: "chart", accounts: bad.accounts })))
      .toBe("bad-chart");
    expect(whyNot([], ask(hr, { kind: "chart", accounts: [] })))
      .toBe("empty-chart");
  });

  it("a chart signed later replaces the one before", () => {
    let log: GexEvent[] = [];
    for (const n of [1, 2]) {
      log = put(log, ask(hr, { kind: "chart", accounts: [
        { code: `${n}00`, name: `Name ${n}` }] }));
      log = put(log, decide(gm, log.length, "sign"));
    }
    expect(chartOf(log)).toEqual([{ code: "200", name: "Name 2" }]);
  });
});

describe("the export log", () => {
  const rec = { kind: "export" as const, by: hr, on, layout: "generic" as
    const, from: "2026-10-01", to: "2026-10-31", format: "csv" as const,
  file: "f.csv", journals: 1, records: 3, debit: "100", credit: "100",
  hash: "a".repeat(64), checksum: false, bom: true };

  it("records an export whole, and refuses a bad record", () => {
    expect(whyNot([], rec)).toBeNull();
    expect(whyNot([], { ...rec, hash: "xyz" })).toBe("bad-export");
    expect(whyNot([], { ...rec, credit: "99" })).toBe("bad-export");
    expect(whyNot([], { ...rec, from: "2026-11-01" })).toBe("bad-export");
  });

  it("a month is exported only when a file covered all of it", () => {
    const part = put([], { ...rec, to: "2026-10-30" });
    expect(exportedOn(part, "2026-10")).toBeNull();
    const whole = put(part, rec);
    expect(exportedOn(whole, "2026-10")).toBe(on);
    expect(exportedOn(whole, "2026-09")).toBeNull();
    const wider = put([], { ...rec, from: "2026-09-15", to: "2026-11-15" });
    expect(exportedOn(wider, "2026-10")).toBe(on);
  });

  it("an export changes nothing but its own log (the books stay)", () => {
    const s: DemoState = { ...INITIAL };
    const next = reduce(s, { type: "gex-log", event: rec });
    expect(next.gexLog).toHaveLength(1);
    const moved = (Object.keys(next) as (keyof DemoState)[]).filter((k) =>
      next[k] !== s[k]);
    expect(moved.sort()).toEqual(["gexLog", "nextGex"]);
  });

  it("a refused step leaves the state as it was", () => {
    const s: DemoState = { ...INITIAL };
    expect(reduceGex(s, { type: "gex-log", event: { ...rec,
      hash: "no" } })).toBe(s);
    expect(reduceGex(GEX_INITIAL, { type: "gex-log", event: rec }).nextGex)
      .toBe(2);
  });
});

describe("the audit lines", () => {
  const act = (s: DemoState, e: GexDraftEvent) => {
    const a = { type: "gex-log" as const, event: e };
    const next = reduce(s, a);
    return { next, line: next === s ? null : auditFor(a, s, src.at({})) };
  };

  it("an export's line names layout, dates, count and hash, no amount", () => {
    const rec = { kind: "export" as const, by: hr, on, layout: "generic" as
      const, from: "2026-10-01", to: "2026-10-31", format: "csv" as const,
    file: "f.csv", journals: 1, records: 3, debit: "93373094",
    credit: "93373094", hash: "ab".repeat(32), checksum: false,
    bom: false };
    const { line } = act({ ...INITIAL }, rec);
    expect(line?.summary).toMatch(/generic/);
    expect(line?.summary).toMatch(/3 records/);
    expect(line?.summary).toMatch(/abababababababab/);
    expect(line?.summary).not.toMatch(/93373094|933,730/);
  });

  it("a mapping change and its sign-off each write a line", () => {
    const a = act({ ...INITIAL }, ask(hr, pay));
    expect(a.line?.action).toBe("setup.accounts-change-asked");
    const b = act(a.next, decide(gm, 1, "sign"));
    expect(b.line?.action).toBe("setup.accounts-change-signed");
    expect(act(a.next, decide(hr, 1, "sign")).line).toBeNull();
  });
});

describe("our accounts", () => {
  it("every account the mapping can name is in the API's chart", () => {
    const json = JSON.parse(readFileSync(join(__dirname,
      "../../../../packages/api/src/ledger/templates/accounts.json"),
    "utf8")) as { accounts: { code: string }[] };
    const have = new Set(json.accounts.map((a) => a.code));
    expect([...OUR_CODES].filter((c) => !have.has(c))).toEqual([]);
  });
});
