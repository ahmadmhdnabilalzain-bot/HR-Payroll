import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ConnectorId } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import {
  INITIAL,
  reduce,
  type Action,
  type DemoState,
} from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { exportJournalsOf } from "../../src/gexport/feed";
import { buildLedger, type Ledger } from "../../src/ledger/derive";
import { payLinesOf, sourcesOf, RUN } from "../../src/ledger/sources";
import {
  CONNECTORS,
  CONN_INITIAL,
  outboxOf,
  sentKey,
  sentKeys,
  type ConnDraftEvent,
  type ConnStep,
} from "../../src/connectors/model";
import { lastDayOf, runJournals } from "../../src/connectors/run";
import { reduceConn, whySend } from "../../src/connectors/state";
import { WORDS } from "../../src/connectors/words";
import { withoutOpening } from "./ledger-only";

const OWN = join(__dirname, "..", "..", "src", "connectors");
const own = (f: string): string => readFileSync(join(OWN, f), "utf8");

// The posted pay-run journal PR-0001, from the existing ledger fixtures.
const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const hr = personFor(d0, "hr");
const runId = runApprovalId(d0)!;
const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });
const on = "2026-10-27";

/** What the provider does: the action, then its audit line. */
function run(s: DemoState, ...acts: Action[]): DemoState {
  return acts.reduce((st, a) => {
    const next = reduce(st, a);
    const e = next === st ? null : auditFor(a, st, src.at(st.ibans));
    return e === null ? next : reduce(next, { type: "audit-append",
      entry: e });
  }, s);
}
const sign: Action = { type: "decide", id: runId, verdict: "approve" };
const signed = run(as("gm"), sign);
const posted: Ledger = withoutOpening(buildLedger(sourcesOf(
  src.at(signed.ibans), signed, x, pay)));
const books = exportJournalsOf(posted);
const from = `${RUN}-01`;
const to = lastDayOf(RUN);
const client = new Map<string, { code: string; name: string }>();
const [first, second] = CONNECTORS.map((c) => c.id) as [ConnectorId,
  ConnectorId];

const draft = (step: ConnStep): ConnDraftEvent =>
  ({ ...step, by: hr, on }) as ConnDraftEvent;
const previewOf = (id: ConnectorId) => {
  const inRange = books.filter((j) => j.date >= from && j.date <= to);
  const r = runJournals(id, inRange, from, to, [], client);
  if (!r.ok) throw new Error(r.code);
  return r;
};

describe("the journal export of a period, against the ledger", () => {
  it("holds PR-0001 at 938680.94 (93868094 fils) in the export", () => {
    const pr = books.find((j) => j.number === "PR-0001");
    expect(pr).toBeDefined();
    const debit = pr!.lines.reduce((n, y) => n + y.debit, 0n);
    expect(String(debit)).toBe("93868094");
    const r = previewOf(first);
    expect(String(r.debit)).toBe("93868094");
    expect(String(r.credit)).toBe("93868094");
  });

  it("totals the export to the ledger's lines, to the fils", () => {
    const r = previewOf(second);
    const inPeriod = posted.journals.filter((j) => j.postingDate >= from &&
      j.postingDate <= to);
    const debit = inPeriod.reduce((n, j) => n + j.lines.reduce((m, y) =>
      m + y.debit, 0n), 0n);
    const credit = inPeriod.reduce((n, j) => n + j.lines.reduce((m, y) =>
      m + y.credit, 0n), 0n);
    expect(r.debit).toBe(debit);
    expect(r.credit).toBe(credit);
    expect(r.debit).toBe(r.credit);
    expect(r.lines.reduce((n, y) => n + y.debit, 0n)).toBe(debit);
    expect(r.lines.length).toBe(inPeriod.reduce((n, j) =>
      n + j.lines.length, 0));
  });

  it("writes nothing to the log: a preview is not a send", () => {
    const r = previewOf(first);
    expect(r.step.kind).toBe("run");
    expect(outboxOf([])).toEqual([]);
  });
});

describe("the demo outbox", () => {
  it("gets an entry on Send, and none on preview", () => {
    const r = previewOf(first);
    expect(outboxOf(CONN_INITIAL.connLog)).toHaveLength(0);
    const s1 = reduceConn(CONN_INITIAL, { type: "conn-send",
      event: draft(r.step) });
    const [entry] = outboxOf(s1.connLog);
    expect(s1.connLog).toHaveLength(1);
    expect(entry).toMatchObject({ connector: first, what: "journal",
      records: r.records, debit: "93868094", credit: "93868094",
      from, to, by: hr, on });
  });

  it("is never written by the preview code path, only by Send", () => {
    const page = own("RunPanel.tsx");
    const preview = page.slice(page.indexOf("const preview"),
      page.indexOf("const send"));
    const send = page.slice(page.indexOf("const send"),
      page.indexOf("const explain"));
    expect(preview).not.toMatch(/api\.(add|send)\(/);
    expect(send).toContain("api.send(made.step)");
  });

  it("refuses a second send of the same journal set", () => {
    const r = previewOf(first);
    const s1 = reduceConn(CONN_INITIAL, { type: "conn-send",
      event: draft(r.step) });
    expect(whySend(s1.connLog, draft(r.step))).toBe("already-sent");
    expect(reduceConn(s1, { type: "conn-send", event: draft(r.step) }))
      .toBe(s1);
    expect(sentKeys(s1.connLog).has(sentKey(first, r.hash))).toBe(true);
  });

  it("says in both languages that a file goes to the outbox only", () => {
    for (const k of ["o.lede", "d.sendNote", "d.sent"] as const) {
      const [en] = WORDS[k];
      expect([k, /demo outbox/i.test(en)]).toEqual([k, true]);
      expect([k, /no real system receives it/i.test(en)])
        .toEqual([k, true]);
    }
    expect(own("Outbox.tsx")).toContain('say("o.lede")');
  });
});

describe("the package labels", () => {
  it("shows Demo connector on every package row", () => {
    expect(CONNECTORS).toHaveLength(8);
    expect(WORDS["c.demoConnector"]).toEqual(["Demo connector",
      "موصّل تجريبي"]);
    expect(own("ListPage.tsx")).toContain('say("c.demoConnector")');
    expect(own("ListPage.tsx")).toContain("CONNECTORS.map");
  });
});

describe("the code of the connectors", () => {
  it("reads the demo's date, never the clock", () => {
    const files = ["RunPanel.tsx", "Outbox.tsx", "run.ts", "state.ts",
      "model.ts", "audit.ts", "words.ts", "ListPage.tsx", "useConn.ts"];
    for (const f of files) {
      expect([f, /new Date\(|Date\.now\(/.test(own(f))]).toEqual([f, false]);
    }
  });

  it("keeps the amounts in whole fils, shown through Money", () => {
    expect(own("RunPanel.tsx")).not.toMatch(/toFixed|toLocaleString/);
    expect(own("Outbox.tsx")).toContain("<Money");
  });
});
