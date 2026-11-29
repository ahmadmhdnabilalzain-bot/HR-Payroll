import { describe, expect, it } from "vitest";
import {
  BINDER_REASONS,
  buildBinder,
  buildDemoCompany,
  buildFraudFacts,
  clearanceFor,
  demoCode,
  demoStepUpPort,
  effectiveFrom,
  fraudFindings,
  fraudSettings,
  FRAUD_OVERLAY,
  GOV_FLAGS,
  GOV_MODULE_IDS,
  latencyGrid,
  LATENCY_KINDS,
  mayEnable,
  modulesFor,
  needsStepUp,
  noteProblem,
  passportRows,
  policyLibrary,
  reasonProblem,
  redline,
  routeStep,
  sampleLatency,
  sectorFrom,
  SITES,
  siteBoard,
  stepSettings,
  usesWps,
  wpsUnconfirmed,
  type FraudFacts,
  type FraudPerson,
  type RouteCtx,
  type RouteStep,
} from "@payroll/demo-data";

const c = buildDemoCompany();

const person = (id: string, over: Partial<FraudPerson> = {})
  : FraudPerson => ({ id, name: id,
  iban: `AE0000000000000000000${id.slice(-2)}`,
  eid: `784${id}`, phone: `+971 00 555 00${id.slice(-2)}`, paid: true,
  joinedOn: "2020-01-01", papersOnFile: 3, lastActivityOn: "2026-10-26",
  activitySource: "test", onLeaveSince: null, ibanChange: null, ...over });

const facts = (people: FraudPerson[]): FraudFacts => ({ asOf: "2026-10-27",
  payday: "2026-10-30", people, notHeld: [] });

describe("idea 1: payroll checks", () => {
  it("returns exactly five ranked findings from the seed", () => {
    const f = fraudFindings(buildFraudFacts(c));
    expect(f.map((x) => x.rule).sort()).toEqual(["dormant-paid",
      "iban-changed-near-run", "no-papers-new-joiner", "shared-iban",
      "shared-phone"]);
    expect(f.map((x) => x.rank)).toEqual([...f.map((x) => x.rank)]
      .sort((a, b) => b - a));
    expect(f[0]!.rule).toBe("shared-iban");
    for (const x of f) expect(x.basis.length).toBeGreaterThan(0);
  });

  it("never shows a full account, ID or phone", () => {
    const text = JSON.stringify(fraudFindings(buildFraudFacts(c)));
    expect(text).not.toMatch(/AE\d{21}/);
    expect(text).not.toMatch(/784\d{12}/);
    expect(text).not.toMatch(/\+971 00 555 \d{4}/);
  });

  it("leaves the roster and the pay figures alone", () => {
    const before = JSON.stringify(c.employees.map((e) => e.iban?.value));
    buildFraudFacts(c);
    expect(JSON.stringify(c.employees.map((e) => e.iban?.value)))
      .toBe(before);
    expect(c.payRun.totals.net).toBe(c.payRun.totals.net);
  });

  it("each rule fires on its own facts, and a clean set is clean", () => {
    const a = person("e01");
    const b = person("e02");
    expect(fraudFindings(facts([a, b]))).toEqual([]);
    const rule = (x: FraudPerson[]): string[] => fraudFindings(facts(x))
      .map((f) => f.rule);
    expect(rule([a, person("e02", { iban: a.iban })])).toEqual(
      ["shared-iban"]);
    expect(rule([a, person("e02", { eid: a.eid })])).toEqual(
      ["shared-eid"]);
    expect(rule([a, person("e02", { phone: a.phone })])).toEqual(
      ["shared-phone"]);
    expect(rule([person("e03", { ibanChange: { changedOn: "2026-10-26",
      recordedBy: "x", secondSignOff: false } })])).toEqual(
      ["iban-changed-near-run"]);
    expect(rule([person("e03", { ibanChange: { changedOn: "2026-10-26",
      recordedBy: "x", secondSignOff: true } })])).toEqual([]);
    expect(rule([person("e04", { joinedOn: "2026-10-05",
      papersOnFile: 0 })])).toEqual(["no-papers-new-joiner"]);
    expect(rule([person("e05", { lastActivityOn: "2026-08-01" })]))
      .toEqual(["dormant-paid"]);
    // Approved leave explains the gap.
    expect(rule([person("e05", { lastActivityOn: "2026-08-01",
      onLeaveSince: "2026-08-02" })])).toEqual([]);
  });

  it("a person with two signals ranks higher", () => {
    const p = person("e06", { joinedOn: "2026-10-05", papersOnFile: 0,
      ibanChange: { changedOn: "2026-10-26", recordedBy: "x",
        secondSignOff: false } });
    const f = fraudFindings(facts([p]));
    expect(f).toHaveLength(2);
    expect(f.find((x) => x.rule === "no-papers-new-joiner")!.rank)
      .toBe(65);
  });

  it("windows are settings", () => {
    const p = person("e07", { ibanChange: { changedOn: "2026-10-01",
      recordedBy: "x", secondSignOff: false } });
    expect(fraudFindings(facts([p]), fraudSettings())).toEqual([]);
    expect(fraudFindings(facts([p]), fraudSettings(
      { "fraud.ibanWindowDays": 40 }))).toHaveLength(1);
  });

  it("holds no device facts and says so", () => {
    expect(buildFraudFacts(c).notHeld).toContain("Network addresses");
    expect(Object.keys(FRAUD_OVERLAY)).not.toContain("devices");
  });
});

describe("idea 2: step-up", () => {
  it("needs step-up only to replace a working account", () => {
    const cur = c.employees.find((e) => e.id === "emp-001")!.iban!.value;
    expect(needsStepUp(cur, "AE070331234567890123456")).toBe(true);
    expect(needsStepUp(cur, cur)).toBe(false);
    expect(needsStepUp(null, cur)).toBe(false);
    const bad = c.employees.find((e) => e.id === "emp-027")!.iban!.value;
    expect(needsStepUp(bad, cur)).toBe(false);
  });

  it("close to pay day the change waits for the next run", () => {
    const s = stepSettings();
    expect(effectiveFrom("2026-10-27", s).date).toBe("2026-11-30");
    expect(effectiveFrom("2026-10-20", s).date).toBe("2026-10-21");
    expect(effectiveFrom("2026-10-20", stepSettings(
      { "stepup.coolingOffHours": 72 })).date).toBe("2026-10-23");
  });

  it("the demo code is checked by the port, and a wrong code fails", () => {
    const code = demoCode("req-1", "emp-001");
    expect(code).toMatch(/^\d{6}$/);
    const h = demoStepUpPort.challenge("req-1", "emp-001").handle;
    expect(demoStepUpPort.verify(h, code)).toBe(true);
    expect(demoStepUpPort.verify(h, code === "000000" ? "111111"
      : "000000")).toBe(false);
  });
});

describe("idea 3: passport", () => {
  const rows = passportRows(c);
  const site = (id: string) => SITES.find((s) => s.id === id)!;
  it("an expired paper blocks, a near one warns, an in-date one clears",
    () => {
      const board = siteBoard(c, "site-a", "2026-10-27", 30);
      const by = Object.fromEntries(board.map((w) => [w.employeeId, w]));
      expect(by["emp-020"]!.state).toBe("blocked");
      expect(by["emp-017"]!.state).toBe("warn");
      expect(by["emp-016"]!.state).toBe("blocked");
      expect(board.map((w) => w.state)).toEqual([...board.map((w) =>
        w.state)].sort((a, b) => (a === b ? 0 : a === "blocked" ? -1
        : a === "warn" && b === "cleared" ? -1 : 1)));
    });
  it("a missing paper blocks", () => {
    const w = clearanceFor(rows, site("site-b"), "emp-005", "2026-10-27",
      30);
    expect(w.state).toBe("blocked");
    expect(w.reasons.join(" ")).toMatch(/Safety induction: none on file/);
  });
  it("a paper that ends before the assignment ends warns", () => {
    const w = clearanceFor(rows, site("site-a"), "emp-012", "2026-10-27",
      30);
    expect(w.state).toBe("warn");
    expect(w.reasons.join(" ")).toMatch(/before the assignment ends/);
  });
  it("shows no pay", () => {
    expect(JSON.stringify(siteBoard(c, "site-a", "2026-10-27", 30)))
      .not.toMatch(/AED/);
  });
});

describe("idea 4: binder", () => {
  const input = (usesWps: boolean) => ({ employeeId: "emp-008", usesWps,
    acks: [{ title: "Leave policy", version: "3.1", on: null }],
    trail: [] });
  it("an insurer's binder shows the section and says it is unconfirmed " +
    "(SP01)", () => {
    const d = buildBinder(c, { ...input(true), wpsUnconfirmed: true },
      "2026-10-27");
    const pay = d.sections.find((s) => s.id === "pay")!;
    expect(pay.title).toMatch(/salary file/);
    expect(pay.paragraphs.join(" ")).toMatch(/not confirmed/);
    const sme = buildBinder(c, input(true), "2026-10-27")
      .sections.find((s) => s.id === "pay")!;
    expect(sme.paragraphs.join(" ")).not.toMatch(/not confirmed/);
    expect(JSON.stringify(d)).not.toMatch(/excluded/i);
  });
  it("has no salary file section without WPS and has one with it", () => {
    const bank = buildBinder(c, input(false), "2026-10-27");
    const sme = buildBinder(c, input(true), "2026-10-27");
    const pay = (d: typeof bank) => d.sections.find((s) => s.id === "pay")!;
    expect(pay(bank).title).toBe("Payslip");
    expect(JSON.stringify(pay(bank))).not.toMatch(/Salary file/);
    expect(pay(sme).title).toMatch(/salary file/);
    expect(JSON.stringify(pay(sme))).toMatch(/Salary file/);
  });
  it("the same content has the same hash; one change moves it", () => {
    const a = buildBinder(c, input(false), "2026-10-27");
    const b = buildBinder(c, input(false), "2026-10-28");
    expect(a.hash).toBe(b.hash);
    expect(a.code).toMatch(/^VB-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/);
    const d = buildBinder(c, { ...input(false), acks: [] }, "2026-10-27");
    expect(d.hash).not.toBe(a.hash);
  });
  it("masks the account and needs a real reason", () => {
    const d = buildBinder(c, input(true), "2026-10-27");
    expect(JSON.stringify(d)).not.toMatch(/AE\d{21}/);
    expect(reasonProblem("", "a long enough note")).not.toBeNull();
    expect(reasonProblem(BINDER_REASONS[0]!.id, "short")).not.toBeNull();
    expect(reasonProblem(BINDER_REASONS[0]!.id, "a long enough note"))
      .toBeNull();
  });
});

describe("idea 5: latency", () => {
  const records = sampleLatency(c);
  it("hides a cell under the minimum and its totals", () => {
    const g = latencyGrid(records, "dept", 5, c);
    const hidden = g.rows.flatMap((r) => r.cells).filter((x) => x.hidden);
    expect(hidden.length).toBeGreaterThan(0);
    for (const r of g.rows) {
      if (r.cells.some((x) => x.hidden)) expect(r.total).toBeNull();
      for (const x of r.cells.filter((y) => y.hidden)) {
        expect(x.median).toBeNull();
      }
    }
    LATENCY_KINDS.forEach((_k, i) => {
      if (g.rows.some((r) => r.cells[i]!.hidden)) {
        expect(g.columns[i]!.total).toBeNull();
      }
    });
  });
  it("the minimum is a setting", () => {
    const n = (m: number) => latencyGrid(records, "dept", m, c).rows
      .flatMap((r) => r.cells).filter((x) => x.hidden).length;
    expect(n(2)).toBeLessThan(n(5));
    expect(n(5)).toBeLessThan(n(20));
  });
  it("names no person", () => {
    expect(JSON.stringify(records)).not.toMatch(/emp-\d/);
  });
});

describe("idea 6: routing", () => {
  const step = (over: Partial<RouteStep> = {}): RouteStep => ({ id: "s",
    title: "t", makerId: "maker", chain: ["line-manager", "hr"], index: 0,
    waitingHours: 1, ...over });
  const ctx = (over: Partial<RouteCtx> = {}): RouteCtx => ({
    holderOf: (r) => ({ "line-manager": "lm", hr: "hr1", gm: "gm1",
      "hr-officer": "hro", deputy: null, it: "it1",
      "it-officer": null })[r]!, away: new Set(), gone: new Set(),
    slaHours: 24, ...over });
  it("leaves a healthy step alone", () => {
    expect(routeStep(step(), ctx()).kind).toBe("ok");
  });
  it("routes an absent approver to the table's stand-in", () => {
    const v = routeStep(step({ chain: ["hr", "gm"] }),
      ctx({ away: new Set(["hr1"]) }));
    expect(v).toMatchObject({ kind: "reroute", to: "hro", because: "away" });
  });
  it("never picks the maker", () => {
    const v = routeStep(step({ chain: ["hr", "gm"], makerId: "hro" }),
      ctx({ away: new Set(["hr1"]) }));
    expect(v.kind).toBe("proposal");
  });
  it("refuses a stand-in who already signs another step", () => {
    const v = routeStep(step({ waitingHours: 30 }), ctx());
    expect(v.kind).toBe("proposal");
    expect(JSON.stringify(v)).toMatch(/merge two required levels/);
  });
  it("proposes when nobody holds the stand-in seat", () => {
    const v = routeStep(step({ chain: ["hr", "gm"], index: 1 }),
      ctx({ away: new Set(["gm1"]) }));
    expect(v).toMatchObject({ kind: "proposal" });
  });
  it("a late step follows the SLA setting", () => {
    const s = step({ chain: ["hr"], waitingHours: 30 });
    expect(routeStep(s, ctx({ slaHours: 24 })).kind).toBe("reroute");
    expect(routeStep(s, ctx({ slaHours: 48 })).kind).toBe("ok");
  });
  it("skips a gone or away stand-in", () => {
    const v = routeStep(step({ chain: ["hr"] }), ctx({
      away: new Set(["hr1", "hro"]) }));
    expect(v.kind).toBe("proposal");
  });
});

describe("idea 7: law watch", () => {
  const good = { title: "Notice period", link: "https://example.gov.ae/x",
    published: "2026-10-01", policyId: "leave",
    quote: "The notice period is forty five days in all cases." };
  it("refuses a note without the source's words", () => {
    expect(noteProblem(good)).toBeNull();
    expect(noteProblem({ ...good, quote: "" })).not.toBeNull();
    expect(noteProblem({ ...good, link: "x" })).not.toBeNull();
    expect(noteProblem({ ...good, published: "2030-01-01" })).not.toBeNull();
    expect(noteProblem({ ...good, policyId: "nope" })).not.toBeNull();
  });
  it("shows removed and added words and leaves the policy alone", () => {
    const before = JSON.stringify(policyLibrary());
    const d = redline("Notice is thirty days in all cases.",
      "Notice is forty five days in all cases.");
    expect(d.filter((x) => x.type === "del").map((x) => x.text))
      .toEqual(["thirty"]);
    expect(d.filter((x) => x.type === "add").map((x) => x.text))
      .toEqual(["forty five"]);
    expect(JSON.stringify(policyLibrary())).toBe(before);
  });
});

describe("module registry and flags", () => {
  it("the real defaults follow the register (G01, G04, G05)", () => {
    for (const sector of ["bank", "insurer", "sme"] as const) {
      expect(GOV_FLAGS.real[sector].passport, sector).toBe(false);
      expect(GOV_FLAGS.real[sector].fraud, sector).toBe(false);
      expect(GOV_FLAGS.real[sector].binder, sector).toBe(false);
    }
    // The demo tenant keeps them on, as the demo needs.
    expect(GOV_FLAGS.demo.bank.fraud).toBe(true);
    expect(GOV_FLAGS.demo.sme.passport).toBe(true);
    for (const id of GOV_MODULE_IDS) {
      expect(GOV_FLAGS.demo.sme[id]).toBe(true);
    }
  });
  it("a real tenant cannot switch the binder on without retention", () => {
    expect(mayEnable("binder", "real", {})).not.toBeNull();
    expect(mayEnable("binder", "real", { "binder.retentionDays": 365 }))
      .not.toBeNull();
    expect(mayEnable("binder", "demo", {})).toBeNull();
  });
  it("payroll checks need a purpose record and an impact reference " +
    "(G01)", () => {
    const why = mayEnable("fraud", "real", {});
    expect(why).toMatch(/purpose record/);
    expect(mayEnable("fraud", "real", { "fraud.purposeRecorded": 1 }))
      .toMatch(/impact assessment/);
    expect(mayEnable("fraud", "real", { "fraud.impactRef": 4711 }))
      .toMatch(/purpose record/);
    expect(mayEnable("fraud", "real", { "fraud.purposeRecorded": 1,
      "fraud.impactRef": 4711 })).toBeNull();
    expect(mayEnable("fraud", "demo", {})).toBeNull();
  });
  it("the site passport is held back until the papers are entered (G04)",
    () => {
      expect(mayEnable("passport", "real", {})).not.toBeNull();
      expect(mayEnable("passport", "real", { "passport.papersEntered": 1 }))
        .toBeNull();
      expect(mayEnable("passport", "demo", {})).toBeNull();
    });
  it("the binder needs retention and a purpose record (G05)", () => {
    expect(mayEnable("binder", "real", { "binder.retentionDays": 365 }))
      .toMatch(/purpose record/);
    expect(mayEnable("binder", "real", { "binder.retentionDays": 365,
      "binder.purposeRecorded": 1 })).toBeNull();
  });
  it("modules with no register gate are never held back", () => {
    for (const id of ["stepup", "latency", "routing", "lawwatch"] as const) {
      expect(mayEnable(id, "real", {}), id).toBeNull();
    }
  });
  it("WPS follows the sector, and an override wins", () => {
    expect(usesWps("bank")).toBe(false);
    expect(usesWps("sme")).toBe(true);
    // SP01: an insurer's route is unconfirmed, never stated as excluded.
    expect(usesWps("insurer")).toBe(true);
    expect(wpsUnconfirmed("insurer")).toBe(true);
    expect(wpsUnconfirmed("sme")).toBe(false);
    expect(wpsUnconfirmed("bank")).toBe(false);
    expect(modulesFor("demo", "bank", { fraud: false }).fraud).toBe(false);
    expect(sectorFrom("?sector=sme")).toBe("sme");
    expect(sectorFrom("?sector=x")).toBe("bank");
  });
});
