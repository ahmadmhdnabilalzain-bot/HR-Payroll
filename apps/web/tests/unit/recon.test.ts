import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { resKey } from "../../src/demo/recon-state";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { areasFor, mayOpen } from "../../src/nav/registry";
import { csvRows, reconDoc, type DocInput } from "../../src/recon/doc";
import { maySee, resolutionsOf, statusOf } from "../../src/recon/model";
import { maskMoney } from "../../src/ui/mask";
import { findMoney } from "../../src/ui/moneyScan";

const src = buildDemoSource();
const d = src.at({});
const who = { by: "emp-028", role: "hr" as const, on: "2026-10-27" };
const P = "2026-10" as const;

const result = (s: DemoState) => d.recon.reconcile(P, {
  resolutions: resolutionsOf(s, P), manual: s.recon.manual,
  rules: s.recon.rules });

/** What the provider does: the action, then its audit line. */
function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, d);
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

function settleAll(s0: DemoState): DemoState {
  let s = run(s0, { type: "recon-load", period: P,
    loaded: { ...who, file: "ZDB-PAYROLL-2026-10.csv" } });
  const entries = result(s).exceptions.filter((e) => e.resolution === null)
    .map((e) => ({ id: e.id, res: { kind: e.proposal.kind, ...who } }));
  s = run(s, { type: "recon-resolve", period: P, entries });
  return s;
}

describe("status of a period", () => {
  it("walks waiting, open, ready, sent, signed", () => {
    const f = { loaded: false, open: 0, sent: false, signed: false };
    expect(statusOf(f)).toBe("waiting");
    expect(statusOf({ ...f, loaded: true, open: 6 })).toBe("open");
    expect(statusOf({ ...f, loaded: true })).toBe("ready");
    expect(statusOf({ ...f, loaded: true, sent: true })).toBe("sent");
    expect(statusOf({ ...f, signed: true })).toBe("signed");
  });
  it("October opens waiting for the statement; September is signed", () => {
    expect(INITIAL.recon.loaded[P]).toBeUndefined();
    expect(INITIAL.recon.signed["2026-09"]?.seed).toBe(true);
  });
});

describe("sign off locks the period", () => {
  it("every action on a signed-off month changes nothing", () => {
    let s = settleAll({ ...INITIAL, role: "hr" });
    expect(result(s).counts.open).toBe(0);
    s = run(s, { type: "recon-ready", period: P, who });
    s = run(s, { type: "recon-sign", period: P,
      who: { ...who, by: "emp-001", role: "gm" } });
    const n = s.auditAdded.length;
    const open = result(s).exceptions[0]!;
    for (const a of [
      { type: "recon-unresolve", period: P, ids: [open.id] },
      { type: "recon-match", period: P, lineId: "x", itemId: "y" },
      { type: "recon-unload", period: P },
      { type: "recon-unready", period: P },
    ] as Action[]) {
      expect(reduce(s, a)).toBe(s);
      expect(run(s, a).auditAdded).toHaveLength(n);
    }
    const back = run(s, { type: "recon-unsign", period: P });
    expect(back.recon.signed[P]).toBeUndefined();
    expect(reduce(back, { type: "recon-unresolve", period: P,
      ids: [open.id] })).not.toBe(back);
  });
  it("a closed month from before the demo cannot be undone", () => {
    const s = { ...INITIAL, role: "gm" as const };
    expect(reduce(s, { type: "recon-unsign", period: "2026-09" })).toBe(s);
  });
});

describe("audit lines", () => {
  it("one per step, with no amount, account or reference", () => {
    let s: DemoState = { ...INITIAL, role: "hr" };
    const steps: Action[] = [
      { type: "recon-load", period: P, loaded: { ...who,
        file: "ZDB-PAYROLL-2026-10.csv" } },
      { type: "recon-resolve", period: P, entries: result(
        { ...s, recon: { ...s.recon } }).exceptions.slice(0, 2).map((e) => (
        { id: e.id, res: { kind: "carry" as const, ...who } })) },
      { type: "recon-rule-add", rule: { ...s.recon.rules[0]!,
        label: "Debits that say WPS FILE PROCESSING FEE" } },
      { type: "recon-ready", period: P, who },
      { type: "recon-unready", period: P },
    ];
    steps.forEach((a, i) => {
      s = run(s, a);
      expect(s.auditAdded).toHaveLength(i + 1);
    });
    for (const e of s.auditAdded) {
      expect(findMoney(e.summary)).toEqual([]);
      expect(e.summary).not.toMatch(/AE\d{2}|ZDB\d/);
    }
  });
});

describe("who may see it", () => {
  it("HR and the General manager only; IT sees nothing", () => {
    expect(maySee("hr") && maySee("gm")).toBe(true);
    for (const r of ["it", "manager", "employee"] as const) {
      expect(maySee(r)).toBe(false);
      expect(mayOpen(r, { section: "pay-run", rest: ["recon"] })).toBe(false);
      expect(areasFor(r).some((a) => a.id.endsWith(".recon"))).toBe(false);
    }
    expect(mayOpen("hr", { section: "pay-run", rest: ["recon"] })).toBe(true);
  });
  it("is not a decision: nothing joins Waiting for a decision", () => {
    const before = d.approvalsInbox().length;
    const s = settleAll({ ...INITIAL, role: "hr" });
    expect(src.at(s.ibans).approvalsInbox()).toHaveLength(before);
    expect(s.decided).toEqual({});
  });
});

describe("masking and plain text", () => {
  const s = settleAll({ ...INITIAL, role: "hr" });
  const r = result(s);
  const input: DocInput = { label: "October 2026", result: r,
    statement: d.recon.statement(P), classWord: d.recon.classWord,
    resolutionWord: d.recon.resolutionWord, mask: maskMoney,
    who: (id) => d.employee(id).name.en, preparedBy: "HR manager",
    signed: null, date: (x) => x, file: "ZDB-PAYROLL-2026-10.csv" };
  it("the statement's own words never read as a figure", () => {
    for (const l of d.recon.statement(P).lines) {
      for (const t of [l.narrative, l.reference, l.id]) {
        expect([t, findMoney(t)]).toEqual([t, []]);
      }
    }
    for (const f of d.recon.files()) {
      expect(findMoney(`${f.name} ${String(f.sizeKb)} KB`)).toEqual([]);
    }
  });
  it("the PDF and CSV carry amounts only as amount cells", () => {
    const doc = reconDoc(input);
    const text: string[] = [];
    for (const sec of doc.sections) {
      text.push(...(sec.paragraphs ?? []));
      for (const row of sec.table?.rows ?? []) {
        for (const c of row) if (typeof c === "string") text.push(c);
      }
      for (const [, v] of sec.kvs ?? []) {
        if (typeof v === "string") text.push(v);
      }
    }
    for (const t of text) expect([t, findMoney(t)]).toEqual([t, []]);
    for (const row of csvRows(input)) {
      for (const c of row) {
        if (typeof c === "string") expect(findMoney(c)).toEqual([]);
      }
    }
    expect(doc.sections.some((x) => x.table !== undefined)).toBe(true);
  });
  it("exception keys are stable per month", () => {
    expect(resKey(P, "x:y")).toBe("2026-10|x:y");
  });
});
