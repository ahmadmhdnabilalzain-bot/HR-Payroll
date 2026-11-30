import {
  CONNECTOR_IDS,
  writeCsv,
  type ConnectorId,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { sha256 } from "@payroll/tenant";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import { AREAS } from "../../src/connectors/areas";
import { maySee } from "../../src/connectors/ConnectorsView";
import {
  CONNECTORS,
  CONN_INITIAL,
  errorLog,
  infoOf,
  lastRun,
  ownCount,
  resolveAccount,
  statusOf,
  whyNotMap,
  type ConnDraftEvent,
  type ConnEvent,
} from "../../src/connectors/model";
import {
  SAMPLE_JOURNALS,
  checkParties,
  lastDayOf,
  runJournals,
  sampleFile,
} from "../../src/connectors/run";
import { reduceConn, whyNot } from "../../src/connectors/state";
import { mayOpen } from "../../src/nav/registry";

const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const on = "2026-10-27";
const client = new Map<string, { code: string; name: string }>();

const put = (log: ConnEvent[], e: ConnDraftEvent): ConnEvent[] => {
  expect(whyNot(log, e)).toBeNull();
  return [...log, { ...e, seq: log.length + 1 } as ConnEvent];
};
const mapRow = (connector: ConnectorId, ours: string, code: string,
  name: string): ConnDraftEvent => ({ kind: "map", by: hr, on, connector, ours,
  client: { code, name } });

describe("the registry", () => {
  it("lists the eight connectors, in the engine's order", () => {
    expect(CONNECTORS.map((c) => c.id)).toEqual([...CONNECTOR_IDS]);
    expect(CONNECTORS.map((c) => c.name)).toEqual([
      "Accounting package A", "Accounting package B",
      "Accounting package C", "Accounting package D", "ERP system A",
      "ERP system B", "ERP system C", "ERP system D"]);
    expect(infoOf("xero")?.name).toBe("Accounting package A");
    expect(infoOf("nobody")).toBeUndefined();
  });

  it("starts empty, never run", () => {
    for (const c of CONNECTORS) {
      expect(statusOf(CONN_INITIAL.connLog, c.id)).toBe("never");
      expect(lastRun(CONN_INITIAL.connLog, c.id)).toBeNull();
    }
  });
});

describe("the account mapping of a connector", () => {
  it("is the connector's own row, then the client's, then a starter", () => {
    const st = resolveAccount([], "xero", client, "5010");
    expect(st).toEqual({ source: "starter", account: { code: "5010",
      name: "Salaries" } });
    client.set("5010", { code: "4010", name: "Pay" });
    expect(resolveAccount([], "xero", client, "5010")?.source)
      .toBe("client");
    const log = put([], mapRow("xero", "5010", "6100", "Staff cost"));
    expect(resolveAccount(log, "xero", client, "5010")).toEqual({
      source: "own", account: { code: "6100", name: "Staff cost" } });
    // Another connector is not touched.
    expect(resolveAccount(log, "sap", client, "5010")?.source)
      .toBe("client");
    expect(ownCount(log, "xero")).toBe(1);
    client.clear();
  });

  it("goes back to the default when reset", () => {
    let log = put([], mapRow("xero", "5010", "6100", "Staff cost"));
    log = put(log, { kind: "map", by: hr, on, connector: "xero",
      ours: "5010", client: null });
    expect(ownCount(log, "xero")).toBe(0);
    expect(whyNotMap(log, "xero", "5010", null)).toBe("no-change");
  });

  it("refuses an unknown account, formula text, blanks and no change",
    () => {
      expect(whyNotMap([], "xero", "9999", { code: "1", name: "a" }))
        .toBe("unknown-account");
      for (const code of ["=1", "+4", "-4", "@x"]) {
        expect(whyNotMap([], "xero", "5010", { code, name: "a" }))
          .toBe("unsafe-text");
      }
      expect(whyNotMap([], "xero", "5010", { code: "1", name: " " }))
        .toBe("empty-client");
      expect(whyNotMap([], "xero", "5010", { code: "1".repeat(41),
        name: "a" })).toBe("too-long");
      const log = put([], mapRow("xero", "5010", "6100", "Staff cost"));
      expect(whyNotMap(log, "xero", "5010", { code: "6100",
        name: "Staff cost" })).toBe("no-change");
    });
});

describe("the demo run of the journal file", () => {
  const dates = ["2026-10-01", "2026-10-31"] as const;

  it("uses the fictional sample when the books hold none", () => {
    const r = runJournals("xero", [], ...dates, [], client);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sample).toBe(true);
    expect(r.journals).toBe(SAMPLE_JOURNALS.length);
    expect(r.debit).toBe(r.credit);
    expect(r.debit).toBe(1562550n + 87500n);
    expect(r.file).toBe("xero-journals-2026-10-01-to-2026-10-31.csv");
    expect(r.hash).toBe(sha256(r.text));
    expect(r.perJournal.reduce((a, j) => a + j.debit, 0n)).toBe(r.debit);
    expect(r.step).toMatchObject({ kind: "run", what: "journal", ok: true,
      problems: [], debit: r.debit.toString(), credit: r.credit
        .toString() });
  });

  it.each([...CONNECTOR_IDS])("%s: the run logs and ties", (id) => {
    const r = runJournals(id, [], ...dates, [], client);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(whyNot([], { ...r.step, by: hr, on })).toBeNull();
  });

  it("writes the connector's own account code into the file", () => {
    const log = put([], mapRow("sap", "5010", "600100", "Staff cost"));
    const r = runJournals("sap", [], ...dates, log, client);
    expect(r.ok && r.text).toContain("600100");
    const other = runJournals("xero", [], ...dates, log, client);
    expect(other.ok && other.text).not.toContain("600100");
  });

  it("never logs a run that did not tie", () => {
    const base = runJournals("xero", [], ...dates, [], client);
    if (!base.ok) throw new Error("run");
    const bad = { ...base.step, credit: "1" };
    expect(whyNot([], { ...bad, by: hr, on })).toBe("bad-run");
    expect(whyNot([], { ...base.step, hash: "xyz", by: hr, on }))
      .toBe("bad-run");
  });

  it("finds the last day of a month without a clock", () => {
    expect(lastDayOf("2026-10")).toBe("2026-10-31");
    expect(lastDayOf("2028-02")).toBe("2028-02-29");
    expect(lastDayOf("2026-02")).toBe("2026-02-28");
  });
});

describe("the supplier and customer check", () => {
  it("passes the sample and logs a run with no problems", () => {
    const r = checkParties("tally", "supplier", sampleFile("tally",
      "supplier", false));
    expect(r.problems).toBe(0);
    expect(r.rows).toBe(3);
    expect(r.step.ok).toBe(true);
    expect(whyNot([], { ...r.step, by: hr, on })).toBeNull();
  });

  it("lists row-level problems for the faulty sample, and logs them", () => {
    const r = checkParties("sap", "customer", sampleFile("sap", "customer",
      true));
    expect(r.step.ok).toBe(false);
    const codes = r.step.problems.map((p) => `${p.row}:${p.code}`);
    expect(codes).toEqual(expect.arrayContaining(["3:bad-email",
      "4:duplicate-code", "5:empty-name"]));
    const log = put([], { ...r.step, by: hr, on });
    expect(statusOf(log, "sap")).toBe("problems");
    expect(errorLog(log, "sap").map((e) => e.problem.code))
      .toContain("bad-email");
    expect(errorLog(log, "xero")).toEqual([]);
  });

  it("a wrong layout or an empty paste is one problem, still logged",
    () => {
      const x = writeCsv({ lead: [], header: ["a"], rows: [["b"]] },
        { bom: false });
      for (const text of [x, ""]) {
        const r = checkParties("odoo", "supplier", text);
        expect(r.step.ok).toBe(false);
        expect(r.step.problems).toHaveLength(1);
        expect(whyNot([], { ...r.step, by: hr, on })).toBeNull();
      }
    });

  it("a run that says ok but lists problems is refused", () => {
    const r = checkParties("odoo", "supplier", "");
    expect(whyNot([], { ...r.step, ok: true, by: hr, on }))
      .toBe("bad-run");
  });
});

describe("the reducer and the audit trail", () => {
  const run = (() => {
    const r = runJournals("zoho", [], "2026-10-01", "2026-10-31", [],
      client);
    if (!r.ok) throw new Error("run");
    return { ...r.step, by: hr, on } as ConnDraftEvent;
  })();

  it("changes nothing but its own log", () => {
    const s: DemoState = { ...INITIAL };
    const next = reduce(s, { type: "conn-log", event: run });
    expect(next.connLog).toHaveLength(1);
    const moved = (Object.keys(next) as (keyof DemoState)[]).filter((k) =>
      next[k] !== s[k]);
    expect(moved.sort()).toEqual(["connLog", "nextConn"]);
  });

  it("a refused step returns the state as it was", () => {
    const s: DemoState = { ...INITIAL };
    const bad = { ...run, hash: "no" } as ConnDraftEvent;
    expect(reduceConn(s, { type: "conn-log", event: bad })).toBe(s);
    expect(reduceConn(CONN_INITIAL, { type: "conn-log", event: run })
      .nextConn).toBe(2);
  });

  it("every run and every mapping change writes one line, no amount",
    () => {
      const a = { type: "conn-log" as const, event: run };
      const s: DemoState = { ...INITIAL };
      const line = auditFor(a, s, d);
      expect(line?.action).toBe("setup.connector-run");
      expect(line?.summary).toMatch(/Accounting package C/);
      expect(line?.summary).toMatch(/demo run/);
      expect(line?.summary).toMatch(/hash [0-9a-f]{16}/);
      expect(line?.summary).not.toMatch(/\d{1,3}(,\d{3})+\.\d\d|\d+\.\d\d/);
      const m = auditFor({ type: "conn-log", event: mapRow("sap", "5010",
        "6", "Pay") }, s, d);
      expect(m?.action).toBe("setup.connector-map-set");
      const u = auditFor({ type: "conn-log", event: { kind: "map", by: hr,
        on, connector: "sap", ours: "5010", client: null } }, s, d);
      expect(u?.action).toBe("setup.connector-map-reset");
    });
});

describe("who may see it", () => {
  it("HR and the General manager, and never the IT manager", () => {
    expect(AREAS.map((a) => [a.id, a.roles, a.noIt])).toEqual([[
      "setup.connectors", ["hr", "gm"], true]]);
    const route = { section: "setup" as const, rest: ["connectors"] };
    const deeper = { section: "setup" as const, rest: ["connectors",
      "xero"] };
    for (const r of [route, deeper]) {
      expect(mayOpen("hr", r)).toBe(true);
      expect(mayOpen("gm", r)).toBe(true);
      expect(mayOpen("it", r)).toBe(false);
      expect(mayOpen("manager", r)).toBe(false);
      expect(mayOpen("employee", r)).toBe(false);
    }
  });

  it("the view lets in HR and the General manager only", () => {
    expect(maySee({ role: "hr" })).toBe(true);
    expect(maySee({ role: "gm" })).toBe(true);
    for (const role of ["it", "manager", "employee"]) {
      expect(maySee({ role })).toBe(false);
    }
  });
});
