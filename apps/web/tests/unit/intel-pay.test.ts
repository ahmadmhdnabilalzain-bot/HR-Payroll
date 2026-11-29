import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { canOpen, canSign, seesPerson, viewerOf, type IpPage }
  from "../../src/intel/pay/access";
import { DEFAULT_SETTINGS, settingsOf } from "../../src/intel/pay/settings";
import { holdInputOf } from "../../src/intel/pay/holdback/model";
import { ALL_AREAS } from "../../src/nav/areas";
import { GRANTS } from "../../src/nav/seats";
import { isDecision } from "../../src/nav/short";

const d = buildDemoData();
const start = (role: Role = "hr"): DemoState => ({ ...INITIAL, role });
const log = (s: DemoState, event: Parameters<typeof reduce>[1] extends
  infer A ? A extends { type: "ip-log"; event: infer E } ? E : never
  : never): DemoState => reduce(s, { type: "ip-log", event });
const stamp = { by: "emp-029", on: "2026-10-27" };
const viewer = (role: Role, grants: DemoState["seatGrants"] = []) =>
  viewerOf({ role, readOnly: false, seatGrants: grants }, personFor(d, role));

describe("the settings are read from the log", () => {
  it("starts at the defaults: no accrual method, hold-back off", () => {
    expect(DEFAULT_SETTINGS.accrualMethod).toBeNull();
    expect(settingsOf([]).holdBack).toBeNull();
    expect(settingsOf([]).wpsApplies).toBe("no");
  });

  it("a change applies and an undo takes it off", () => {
    let s = log(start(), { ...stamp, kind: "setting",
      change: { key: "accrualMethod", value: "accrue-from-joining" } });
    expect(settingsOf(s.ipLog).accrualMethod).toBe("accrue-from-joining");
    s = reduce(s, { type: "ip-unlog", seq: s.ipLog[0]!.seq });
    expect(settingsOf(s.ipLog).accrualMethod).toBeNull();
  });

  it("hold-back needs a rule; payments and releases come from the log",
    () => {
      let s = log(start(), { ...stamp, kind: "setting", change: {
        key: "holdBack", value: { bps: 2000, clause: "4.2",
          acceptedOn: "2026-01-05" } } });
      s = log(s, { ...stamp, kind: "hb-paid", lineId: "sl-1", paidOn:
        "2026-10-20" });
      s = log(s, { ...stamp, kind: "hb-release", lineId: "sl-1" });
      const i = holdInputOf(settingsOf(s.ipLog), s.ipLog);
      expect(i.bps).toBe(2000);
      expect(i.paid["sl-1"]).toBe("2026-10-20");
      expect(i.released.has("sl-1")).toBe(true);
    });
});

describe("who opens what", () => {
  const pages: IpPage[] = ["liability", "wps", "holdback", "recurring",
    "slider", "lattice", "dependants", "travel", "settings", "finding"];

  it("IT sees none of it", () => {
    for (const p of pages) expect(canOpen(viewer("it"), p), p).toBe(false);
  });

  it("a manager has the lattice only", () => {
    for (const p of pages) {
      expect(canOpen(viewer("manager"), p), p).toBe(p === "lattice");
    }
  });

  it("an employee has own pages, never the company ones", () => {
    const own = ["holdback", "slider", "lattice", "dependants", "travel"];
    for (const p of pages) {
      expect(canOpen(viewer("employee"), p), p).toBe(own.includes(p));
    }
  });

  it("HR and the General manager open everything; only the GM signs", () => {
    for (const p of pages) {
      expect(canOpen(viewer("hr"), p), p).toBe(true);
      expect(canOpen(viewer("gm"), p), p).toBe(true);
    }
    expect(canSign(viewer("gm"))).toBe(true);
    expect(canSign(viewer("hr"))).toBe(false);
  });

  it("the finance seat reads totals, never one person's pay", () => {
    const fin = viewer("employee", ["finance_officer"]);
    expect(canOpen(fin, "liability")).toBe(true);
    expect(canOpen(fin, "recurring")).toBe(true);
    expect(canOpen(fin, "wps")).toBe(false);
    expect(seesPerson(fin)).toBe(false);
    const grant = GRANTS.find((g) => g.id === "finance_officer")!;
    expect(grant.areas).toContain("ip.liability");
    expect(grant.areas).toContain("ip.recurring");
  });
});

describe("nothing here moves the headline numbers", () => {
  it("the pay run and the waiting count are untouched", () => {
    let s = start();
    for (const event of [
      { ...stamp, kind: "earmark" as const, amount: 100n as never,
        asOf: "2026-10-27" },
      { ...stamp, kind: "leaver" as const, employeeId: "emp-020",
        lastDay: "2027-01-15", reason: "x" },
      { ...stamp, kind: "wps-sample" as const, active: true }]) {
      s = log(s, event);
    }
    expect(waitingCount(d, s)).toBe(4);
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });

  it("no area of this module is a decision that adds to Waiting", () => {
    for (const a of ALL_AREAS.filter((x) => x.id.startsWith("ip."))) {
      expect(a.count, a.id).toBeUndefined();
      expect(isDecision(a)).toBe(true);
    }
  });

  it("every area refuses the IT role", () => {
    for (const a of ALL_AREAS.filter((x) => x.id.startsWith("ip."))) {
      expect(a.roles ?? [], a.id).not.toContain("it");
    }
  });
});

describe("the audit trail holds no amount", () => {
  it("an earmark proposal says so without a figure", () => {
    const e = auditFor({ type: "ip-log", event: { ...stamp, kind: "earmark",
      amount: 123456789n as never, asOf: "2026-10-27" } }, start(), d)!;
    expect(e.action).toBe("pay.intel-earmark");
    expect(e.summary).not.toMatch(/AED|\d{1,3},\d{3}|123456789/);
    expect(e.summary).toMatch(/no money moves/);
  });

  it("a claim and an undo are lines too", () => {
    const e = auditFor({ type: "ip-log", event: { ...stamp,
      kind: "dep-claim", sponsorId: "emp-016", depId: "dep-02",
      allowance: "school", amount: 900000n as never, note: "Term 1" } },
    start(), d)!;
    expect(e.summary).not.toMatch(/AED|9,000|900000/);
    let s = log(start(), { ...stamp, kind: "wps-sample", active: true });
    const u = auditFor({ type: "ip-unlog", seq: s.ipLog[0]!.seq }, s, d)!;
    expect(u.action).toBe("pay.intel-step-undone");
    s = reduce(s, { type: "ip-unlog", seq: s.ipLog[0]!.seq });
    expect(s.ipLog).toHaveLength(0);
  });
});
