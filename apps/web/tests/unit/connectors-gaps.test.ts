import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CONNECTOR_IDS, type ConnectorId } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  CONNECTORS,
  CONN_INITIAL,
  sentKey,
  type ConnDraftEvent,
  type ConnEvent,
  type ConnStep,
} from "../../src/connectors/model";
import { reconcile } from "../../src/connectors/reconcile";
import {
  SAMPLE_JOURNALS,
  checkParties,
  runJournals,
  sampleFile,
} from "../../src/connectors/run";
import {
  reduceConn,
  whyNot,
  whyNotRetry,
  type ConnAction,
} from "../../src/connectors/state";

type RunStep = Extract<ConnStep, { kind: "run" }>;
const first = CONNECTOR_IDS[0] as ConnectorId;
const second = CONNECTOR_IDS[1] as ConnectorId;
const on = "2026-10-27";
const dates = ["2026-10-01", "2026-10-31"] as const;
const client = new Map<string, { code: string; name: string }>();

const draft = (step: RunStep): ConnDraftEvent =>
  ({ ...step, by: "tester", on }) as ConnDraftEvent;

const add = (s: typeof CONN_INITIAL, step: RunStep) =>
  reduceConn(s, { type: "conn-log", event: draft(step) } as ConnAction);

/** A journal file sent to the demo outbox (the switch on). */
const send = (s: typeof CONN_INITIAL, step: RunStep) =>
  reduceConn(s, { type: "conn-send", event: draft(step) } as ConnAction);

const sentJournal = (id: ConnectorId) => {
  const r = runJournals(id, [], ...dates, [], client);
  if (!r.ok) throw new Error("run");
  return r;
};

describe("the direction of a connector", () => {
  it("is both, for each of the eight connectors", () => {
    expect(CONNECTORS).toHaveLength(8);
    for (const c of CONNECTORS) expect([c.id, c.direction])
      .toEqual([c.id, "both"]);
  });

  it("is read by the list page, not a literal", () => {
    const page = readFileSync(join(__dirname, "..", "..", "src",
      "connectors", "ListPage.tsx"), "utf8");
    expect(page).toContain("directionWord(api.on, c.direction)");
    expect(page).not.toMatch(/say\("c\.dir\.both"\)/);
  });
});

describe("the sent key", () => {
  it("joins the connector and the file hash, and differs by connector",
    () => {
      expect(sentKey(first, "ab")).toBe(`${first}:ab`);
      expect(sentKey(first, "ab")).not.toBe(sentKey(second, "ab"));
    });
});

describe("the sent guard", () => {
  it("refuses a journal file already sent, and writes nothing", () => {
    const r = sentJournal(first);
    const s1 = send(CONN_INITIAL, r.step);
    expect(s1.connLog).toHaveLength(1);
    expect(whyNot(s1.connLog, draft(r.step))).toBe("already-sent");
    const s2 = add(s1, r.step);
    expect(s2).toBe(s1);
  });

  it("allows the same file hash for another connector", () => {
    const r = sentJournal(first);
    const s1 = send(CONN_INITIAL, r.step);
    expect(whyNot(s1.connLog, draft({ ...r.step, connector: second })))
      .toBeNull();
  });

  it("does not guard party checks, which send nothing", () => {
    const text = sampleFile(first, "supplier", false);
    const r = checkParties(first, "supplier", text);
    const s1 = add(CONN_INITIAL, r.step);
    expect(whyNot(s1.connLog, draft(r.step))).toBeNull();
    expect(add(s1, r.step).connLog).toHaveLength(2);
  });

  it("refuses a journal run with no journal numbers, or repeated ones",
    () => {
      const r = sentJournal(second);
      expect(whyNot([], draft({ ...r.step, journalIds: [] })))
        .toBe("bad-run");
      expect(whyNot([], draft({ ...r.step, journalIds: ["A", "A"] })))
        .toBe("bad-run");
      expect(r.step.journalIds)
        .toEqual(SAMPLE_JOURNALS.map((j) => j.number));
    });
});

describe("the retry of a failed run", () => {
  const faulty = checkParties(first, "supplier", sampleFile(first,
    "supplier", true));
  const passing = checkParties(first, "supplier", sampleFile(first,
    "supplier", false));

  it("re-runs the same file and records retryOf on the new row", () => {
    const s1 = add(CONN_INITIAL, faulty.step);
    expect(s1.connLog[0]).toMatchObject({ ok: false, seq: 1 });
    const s2 = reduceConn(s1, { type: "conn-retry", of: 1,
      event: draft(passing.step) });
    expect(s2.connLog).toHaveLength(2);
    expect(s2.connLog[1]).toMatchObject({ seq: 2, retryOf: 1, ok: true });
  });

  it("refuses a retry of a run that passed", () => {
    const s1 = add(CONN_INITIAL, passing.step);
    expect(whyNotRetry(s1.connLog, 1, draft(passing.step))).toBe("bad-run");
    expect(reduceConn(s1, { type: "conn-retry", of: 1,
      event: draft(passing.step) })).toBe(s1);
  });

  it("refuses a retry of a sent journal file as already-sent", () => {
    const r = sentJournal(first);
    const s1 = send(CONN_INITIAL, r.step);
    expect(whyNotRetry(s1.connLog, 1, draft(r.step))).toBe("already-sent");
    expect(reduceConn(s1, { type: "conn-retry", of: 1,
      event: draft(r.step) })).toBe(s1);
  });

  it("refuses a retry of another file, an unknown run, or a bare retryOf",
    () => {
      const s1 = add(CONN_INITIAL, faulty.step);
      const other = checkParties(second, "supplier", sampleFile(second,
        "supplier", false));
      expect(whyNotRetry(s1.connLog, 1, draft(other.step))).toBe("bad-run");
      expect(whyNotRetry(s1.connLog, 9, draft(passing.step)))
        .toBe("bad-run");
      const bare = { ...draft(passing.step), retryOf: 1 } as ConnDraftEvent;
      expect(whyNot(s1.connLog, bare)).toBe("bad-run");
    });

  it("refuses a second retry once a retry has passed", () => {
    const s1 = add(CONN_INITIAL, faulty.step);
    const s2 = reduceConn(s1, { type: "conn-retry", of: 1,
      event: draft(passing.step) });
    expect(whyNotRetry(s2.connLog, 1, draft(passing.step))).toBe("bad-run");
  });
});

describe("the reconciliation of the books", () => {
  const ids = SAMPLE_JOURNALS.map((j) => j.number);
  const [n1, n2] = ids as [string, string];

  it("counts sent journals, lists the rest, once each", () => {
    const log = send(CONN_INITIAL, sentJournal(first).step).connLog;
    const r = reconcile(log, [n1, n2, "SMP-9999", n1]);
    expect(r).toEqual({ sent: 2, notSent: ["SMP-9999"], sentTwice: [] });
    expect(Number.isInteger(r.sent)).toBe(true);
  });

  it("names a journal sent in two files", () => {
    const s1 = send(CONN_INITIAL, sentJournal(first).step);
    const s2 = send(s1, sentJournal(second).step);
    const r = reconcile(s2.connLog, [n1, n2, "SMP-9999"]);
    expect(r).toEqual({ sent: 2, notSent: ["SMP-9999"],
      sentTwice: [n1, n2] });
  });

  it("holds nothing for an empty log", () => {
    const log: ConnEvent[] = [];
    expect(reconcile(log, [n1, n2])).toEqual({ sent: 0,
      notSent: [n1, n2], sentTwice: [] });
  });
});
