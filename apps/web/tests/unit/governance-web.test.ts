import { afterEach, describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import { gate, viewerOf } from "../../src/intel/governance/access";
import {
  reduceGov,
  UNDOABLE,
  type GovAction,
  type GovDraftEvent,
} from "../../src/intel/governance/log";
import { govItem } from "../../src/intel/governance/item";
import {
  findingRows,
  namedIn,
  routeRows,
  stepRequests,
} from "../../src/intel/governance/model";
import { setTenantForTests } from "../../src/intel/governance/modules";
import { areasFor } from "../../src/nav/registry";
import { resolveItem } from "../../src/item/resolve";

const d = buildDemoData();
const FINDING = "f.shared-iban.emp-020.emp-025";

const as = (role: Role, over: Partial<DemoState> = {}): DemoState =>
  ({ ...INITIAL, role, ...over });

const log = (s: DemoState, event: GovDraftEvent): DemoState =>
  reduceGov(s, { type: "gov-log", event });

const ev = <E extends GovDraftEvent>(e: E): E => e;
const base = { by: "emp-028", on: "2026-10-27" };

afterEach(() => setTenantForTests("demo", "bank"));

describe("the log: undo takes the entry off", () => {
  it("removes a resolved check, and hangs request steps off the request",
    () => {
      let s = as("hr");
      s = log(s, ev({ ...base, kind: "fraud-resolve", findingId: "x",
        outcome: "explained", note: "" }));
      expect(s.govLog).toHaveLength(1);
      s = reduceGov(s, { type: "gov-unlog", seq: 1 });
      expect(s.govLog).toHaveLength(0);
      const draft = { kind: "off-cycle" as const, personId: "emp-004",
        makerRole: "hr" as const, channel: "in-app" as const,
        reason: "A reason here", newIban: "", amount: 100 };
      s = log(s, ev({ ...base, kind: "step-raise", draft }));
      s = log(s, ev({ ...base, by: "emp-001", kind: "step-decide",
        requestId: "sr-2", verdict: "approve" }));
      s = log(s, ev({ ...base, by: "emp-001", kind: "step-confirm",
        requestId: "sr-2" }));
      expect(s.govLog).toHaveLength(3);
      s = reduceGov(s, { type: "gov-unlog", seq: 2 });
      expect(s.govLog).toHaveLength(0);
    });

  it("never takes back the binder's access log", () => {
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "binder-open", employeeId: "emp-008",
      reasonId: "audit", note: "A review asked." }));
    expect(UNDOABLE).not.toContain("binder-open");
    expect(UNDOABLE).not.toContain("binder-compile");
    expect(UNDOABLE).not.toContain("binder-download");
    expect(reduceGov(s, { type: "gov-unlog", seq: 1 })).toBe(s);
  });
});

describe("a typed link: every seat", () => {
  const open = (s: DemoState, id = FINDING) =>
    resolveItem({ d, s, time: null }, "gov", id).status;

  it("HR and the General manager open it", () => {
    expect(open(as("hr"))).toBe("ok");
    expect(open(as("gm"))).toBe("ok");
  });
  it("the team manager, the employee and IT do not", () => {
    expect(open(as("manager"))).toBe("missing");
    expect(open(as("employee"))).toBe("missing");
    expect(open(as("it"))).toBe("missing");
  });
  it("a finance seat opens it; a named person does not", () => {
    const fin = as("employee", { seatGrants: ["finance_officer"],
      meId: "emp-026" });
    expect(open(fin)).toBe("ok");
    expect(open({ ...fin, meId: "emp-025" })).toBe("missing");
    expect(open({ ...fin, meId: "emp-020" })).toBe("missing");
  });
  it("another seat and a read-only seat do not", () => {
    expect(open(as("employee", { seatGrants: ["recruiter"],
      meId: "emp-022" }))).toBe("missing");
    expect(open(as("gm", { seatGrants: ["chairman_readonly"],
      readOnly: true }))).toBe("missing");
  });
  it("an unknown or empty id is missing, even for HR", () => {
    expect(open(as("hr"), "f.nope")).toBe("missing");
    expect(open(as("hr"), "x")).toBe("missing");
    expect(open(as("hr"), "s.sr-9")).toBe("missing");
  });
  it("a step-up item is not open to a team manager either", () => {
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "step-raise", draft: { kind:
      "off-cycle", personId: "emp-004", makerRole: "hr", channel: "in-app",
    reason: "A reason here", newIban: "", amount: 100 } }));
    expect(open(s, "s.sr-1")).toBe("ok");
    expect(open({ ...s, role: "manager" }, "s.sr-1")).toBe("missing");
  });
});

describe("the seat rule on the pages", () => {
  it("gives IT, a manager and an employee 'no', and HR 'ok'", () => {
    const g = (s: DemoState, m: Parameters<typeof gate>[1]) =>
      gate(viewerOf(d, s), m);
    for (const m of ["fraud", "stepup", "binder", "latency", "routing",
      "lawwatch", "settings"] as const) {
      expect(g(as("hr"), m)).toBe("ok");
      expect(g(as("gm"), m)).toBe("ok");
      for (const r of ["it", "manager", "employee"] as const) {
        expect(g(as(r), m)).toBe("no");
      }
    }
    const fin = as("employee", { seatGrants: ["finance_officer"] });
    expect(g(fin, "fraud")).toBe("ok");
    expect(g(fin, "binder")).toBe("no");
  });
  it("a read-only seat never acts", () => {
    const ro = as("gm", { readOnly: true, seatGrants:
      ["chairman_readonly"] });
    expect(gate(viewerOf(d, ro), "fraud")).toBe("no");
    expect(gate(viewerOf(d, ro), "latency")).toBe("ok");
  });
});

describe("an off module leaves no link", () => {
  const ids = (role: Role): string[] => areasFor({ role, grants: [] })
    .filter((a) => a.id.startsWith("intel.")).map((a) => a.id);
  it("the demo bank has no passport; an SME has it", () => {
    expect(ids("hr")).not.toContain("intel.passport");
    expect(ids("hr")).toContain("intel.fraud");
    expect(ids("hr")).toContain("intel.binder");
    setTenantForTests("demo", "sme");
    expect(ids("hr")).toContain("intel.passport");
  });
  it("a real bank has no passport, binder or payroll checks (G01)", () => {
    setTenantForTests("real", "bank");
    expect(ids("hr")).not.toContain("intel.fraud");
    expect(ids("hr")).not.toContain("intel.passport");
    expect(ids("hr")).not.toContain("intel.binder");
    expect(ids("hr")).toContain("intel.stepup");
    expect(gate(viewerOf(d, as("hr")), "binder")).toBe("off");
  });
  it("IT and the employee have no governance link at all", () => {
    // Other families (people, operations) have staff-facing areas of
    // their own; this test is about the governance family only.
    const other = (x: string): boolean => new RegExp("^intel\\.(fraud|"
      + "stepup|passport|binder|latency|routing|law|gov-settings)$").test(x);
    expect(ids("it").filter(other)).toEqual([]);
    expect(ids("employee").filter(other)).toEqual([]);
    expect(ids("manager").filter(other)).toEqual([]);
  });
});

describe("the trail names nobody", () => {
  // The actor is named, as on every line of the trail; the people a
  // check or a case is about are not.
  const names = d.employees().filter((e) => e.id !== "emp-028")
    .map((e) => e.name.en);
  const events: GovDraftEvent[] = [
    ev({ ...base, kind: "fraud-resolve", findingId: "shared-iban.emp-020." +
      "emp-025", outcome: "passed-up", note: "Nimal Perera shares it." }),
    ev({ ...base, kind: "step-raise", draft: { kind: "iban-change",
      personId: "emp-004", makerRole: "hr", channel: "phone",
      reason: "Sara Haddad called", newIban: "AE000000000000000000000",
      amount: 0 } }),
    ev({ ...base, kind: "step-decide", requestId: "sr-1",
      verdict: "approve" }),
    ev({ ...base, kind: "step-confirm", requestId: "sr-1" }),
    ev({ ...base, kind: "dispatch", siteId: "site-a", employeeId: "emp-020",
      acknowledged: true }),
    ev({ ...base, kind: "binder-open", employeeId: "emp-008",
      reasonId: "disciplinary", note: "Saeed Al Mazrouei, second warning" }),
    ev({ ...base, kind: "binder-compile", employeeId: "emp-008",
      code: "VB-AAAA-BBBB-CCCC" }),
    ev({ ...base, kind: "route-apply", stepId: "rs-4", to: "emp-028",
      rule: "Line manager is on leave; the table names HR manager." }),
    ev({ ...base, kind: "law-check", sourceId: "src-leg-33" }),
  ];
  it("each line holds no name, no account, no basis", () => {
    for (const event of events) {
      const a: GovAction = { type: "gov-log", event };
      const line = auditFor(a, as("hr"), d);
      expect(line, event.kind).not.toBeNull();
      const text = `${line!.summary} ${JSON.stringify(line!.subject)}`;
      for (const n of names) expect(text).not.toContain(n);
      expect(text).not.toMatch(/AE\d{21}/);
      expect(line!.subject.personId ?? null).toBeNull();
      expect(line!.subject.kind).not.toBe("employee");
    }
  });
  it("an undo is its own line", () => {
    let s = as("hr");
    s = log(s, events[0]!);
    const line = auditFor({ type: "gov-unlog", seq: 1 }, s, d);
    expect(line?.summary).toMatch(/took back a governance step/);
  });
});

describe("the figures stay where they were", () => {
  it("the headline and HR's waiting count do not move", () => {
    const before = JSON.stringify(d.headline(), (_k, x) =>
      typeof x === "bigint" ? x.toString() : x);
    const w0 = waitingCount(d, as("hr"));
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "fraud-resolve", findingId: "x",
      outcome: "explained", note: "" }));
    s = log(s, ev({ ...base, kind: "step-raise", draft: { kind:
      "off-cycle", personId: "emp-004", makerRole: "hr", channel: "in-app",
    reason: "A reason here", newIban: "", amount: 100 } }));
    expect(waitingCount(d, s)).toBe(w0);
    expect(w0).toBe(4);
    expect(JSON.stringify(d.headline(), (_k, x) =>
      typeof x === "bigint" ? x.toString() : x)).toBe(before);
    const h = d.headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.grossTotalFils)).toBe("93868094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(String(h.heldNetFils)).toBe("2530000");
  });
});

describe("derived state", () => {
  it("five checks, none settled; a settled one is marked", () => {
    const rows = findingRows(d, as("hr"));
    expect(rows).toHaveLength(5);
    expect(rows.every((r) => r.done === null)).toBe(true);
    expect(namedIn(rows[0]!.f, "emp-020")).toBe(true);
    const s = log(as("hr"), ev({ ...base, kind: "fraud-resolve",
      findingId: rows[0]!.f.id, outcome: "explained", note: "" }));
    expect(findingRows(d, s)[0]!.done?.outcome).toBe("explained");
  });
  it("a request: HR asks, the GM decides; the maker cannot", () => {
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "step-raise", draft: { kind:
      "off-cycle", personId: "emp-004", makerRole: "hr", channel: "phone",
    reason: "A reason here", newIban: "", amount: 100 } }));
    const r = stepRequests(d, s)[0]!;
    expect(r.checkerRole).toBe("gm");
    expect(r.checkerId).toBe("emp-001");
    expect(r.makerId).toBe("emp-028");
    expect(r.stage).toBe("waiting");
  });
  it("nobody decides a request for the person it is for", () => {
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "step-raise", draft: { kind:
      "iban-change", personId: "emp-001", makerRole: "hr", channel:
      "in-app", reason: "A reason here", newIban: "AE0", amount: 0 } }));
    const r = stepRequests(d, s)[0]!;
    expect(r.checkerId).toBeNull();
    expect(r.blockedWhy).toMatch(/person it is for/);
  });
  it("the sample queue: one reroute, the rest ask a person", () => {
    const rows = routeRows(d, as("hr"));
    const by = Object.fromEntries(rows.map((r) => [r.sample.id,
      r.verdict.kind]));
    expect(by["rs-1"]).toBe("ok");
    expect(by["rs-2"]).toBe("proposal");
    expect(by["rs-3"]).toBe("proposal");
    expect(by["rs-5"]).toBe("proposal");
    expect(by["rs-6"]).toBe("proposal");
    expect(rows.filter((r) => r.verdict.kind === "reroute")).toHaveLength(
      by["rs-4"] === "reroute" ? 1 : 0);
  });
});

describe("the item resolver reads the log", () => {
  it("shows the settled state", () => {
    let s = as("hr");
    s = log(s, ev({ ...base, kind: "fraud-resolve", findingId:
      "shared-iban.emp-020.emp-025", outcome: "explained", note: "" }));
    const m = govItem({ d, s, time: null }, FINDING);
    expect(m?.state).toBe("done");
    expect(m?.personId).toBeNull();
  });
});
