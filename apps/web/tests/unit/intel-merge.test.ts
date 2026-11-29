import { describe, expect, it } from "vitest";
import {
  calculateSettlement,
  fils,
  GRATUITY_PACKS,
  mulDiv,
} from "@payroll/engine";
import { approvalItems } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { IntelOp } from "../../src/demo/intel-state";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import {
  analyse,
  liveUnitOf,
  startDraft,
} from "../../src/intel/workforce/merge";
import { moduleOn, resetFlags } from "../../src/intel/workforce/flags";
import { FORBIDDEN } from "../../src/intel/workforce/rules";
import {
  isHr,
  isOffice,
  readsShared,
  readsSharedInFull,
  readsSharedTotals,
} from "../../src/intel/workforce/access";
import { mergeDoc } from "../../src/intel/workforce/docs";
import { defaultKind } from "../../src/intel/workforce/whatif";
import { areasFor } from "../../src/nav/registry";
import { PERSON_PAY } from "../../src/nav/seats";

const src = buildDemoSource();
const d = src.at({});
const wf = d.workforce;
const seed = wf.seed;
const asOf = seed.asOf;
const ctx = { asOf, regulatedRolesOn: true,
  unusedLeaveDays: wf.unusedLeaveDays };
const go = (s: DemoState, op: IntelOp): DemoState =>
  reduce(s, { type: "intel", ...op });
const base = (): DemoState => ({ ...INITIAL, role: "hr" });
const started = (): DemoState => go(base(), { op: "draft-new",
  name: "Test", on: asOf, ...startDraft(seed) });
const draftOf = (s: DemoState) => s.intel.drafts[0]!;
const settings = INITIAL.intel.settings;

describe("the draft starts as the live structure", () => {
  it("has a unit for every department site and every person in one", () => {
    const dr = draftOf(started());
    expect(Object.keys(dr.assign)).toHaveLength(seed.people.length);
    expect(dr.units.length).toBeGreaterThanOrEqual(9);
    for (const p of seed.people) {
      expect(dr.assign[p.id]).toBe(liveUnitOf(seed, p));
      expect(dr.managers[p.id]).toBe(p.managerId);
    }
    const out = analyse(seed, dr, settings, ctx);
    expect(out.redundant).toBe(0);
    expect(out.moved).toBe(0);
    expect(out.oneOff).toBe(0n);
    expect(out.monthlyAfter).toBe(out.monthlyBefore);
  });
});

describe("moves, merges and the duplicates they make", () => {
  it("a move changes one unit and a no-op returns the same state", () => {
    const s = started();
    const dr = draftOf(s);
    const p = seed.people[0]!;
    const to = dr.units.find((u) => u.id !== dr.assign[p.id])!.id;
    const s2 = go(s, { op: "move", draftId: dr.id, personId: p.id,
      unitId: to });
    expect(draftOf(s2).assign[p.id]).toBe(to);
    expect(go(s2, { op: "move", draftId: dr.id, personId: p.id,
      unitId: to })).toBe(s2);
    expect(go(s, { op: "move", draftId: "nope", personId: p.id,
      unitId: to })).toBe(s);
  });

  it("merging branches doubles a role up and then lists it", () => {
    const s = started();
    const dr = draftOf(s);
    const out0 = analyse(seed, dr, settings, ctx);
    const across = out0.duplicates.filter((x) => x.kind === "across");
    expect(across.length).toBeGreaterThan(0);
    const x = across[0]!;
    const [a, c] = [x.units[0]!.unitId, x.units[1]!.unitId];
    const s2 = go(s, { op: "merge", draftId: dr.id, from: a, into: c });
    const out1 = analyse(seed, draftOf(s2), settings, ctx);
    expect(draftOf(s2).units.some((u) => u.id === a)).toBe(false);
    expect(out1.duplicates.some((y) => y.kind === "doubled" &&
      y.jobKey === x.jobKey && y.grade === x.grade)).toBe(true);
    expect(go(s2, { op: "merge", draftId: dr.id, from: a, into: c }))
      .toBe(s2);
  });
});

describe("a redundancy costs what the engine says", () => {
  it("ties out to the settlement, the notice and the pay in lieu", () => {
    const p = seed.people.find((x) => !x.uaeNational && x.grade <= 5)!;
    const s = go(started(), { op: "redundant", draftId: "draft-1",
      personId: p.id, on: true });
    const out = analyse(seed, draftOf(s), settings, ctx);
    const c = out.costs[0]!;
    expect(c.personId).toBe(p.id);
    const last = c.lastWorkingDate!;
    const eos = calculateSettlement({ gratuity: {
      joiningDate: p.joiningDate, lastWorkingDate: last,
      unpaidLeaveDays: 0, lastBasicMonthly: p.basicMonthly,
      workerClass: p.workerClass },
    unusedLeaveDays: wf.unusedLeaveDays(p.id, last) }, GRATUITY_PACKS)
      .value;
    const lieu = mulDiv(p.monthlyWage, BigInt(c.noticeDays!), 30n,
      "HALF_UP");
    expect(c.gratuity).toBe(eos.gratuity);
    expect(c.leavePay).toBe(eos.leavePay);
    expect(c.total).toBe(fils(eos.total + lieu));
    expect(out.oneOff).toBe(c.total);
    expect(out.monthlyBefore - out.monthlyAfter).toBe(p.monthlyWage);
    expect(defaultKind(p, asOf)).toBeTruthy();
  });

  it("any redundancy brings the 43/2025 warning and a smaller base", () => {
    const p = seed.people.find((x) => !x.uaeNational)!;
    const s = go(started(), { op: "redundant", draftId: "draft-1",
      personId: p.id, on: true });
    const em = analyse(seed, draftOf(s), settings, ctx).emirati;
    if ("ok" in em) throw new Error("needs");
    expect(em.reduces).toBe(true);
    expect(em.warnings.join(" ")).toMatch(/Cabinet Resolution No. 43/);
    expect(em.after.base).toBe(em.before.base - 1);
  });

  it("an authorised individual is counted for the non-objection note",
    () => {
      const h = seed.people.find((x) => x.regulated === "authorised")!;
      const s = go(started(), { op: "redundant", draftId: "draft-1",
        personId: h.id, on: true });
      expect(analyse(seed, draftOf(s), settings, ctx).authorised).toBe(1);
    });
});

describe("reporting lines and grades", () => {
  it("flags a report whose manager is marked redundant", () => {
    const boss = seed.people.find((x) =>
      seed.people.some((y) => y.managerId === x.id))!;
    const s = go(started(), { op: "redundant", draftId: "draft-1",
      personId: boss.id, on: true });
    const out = analyse(seed, draftOf(s), settings, ctx);
    expect(out.conflicts.some((c) => c.managerId === boss.id &&
      c.kind === "manager-redundant")).toBe(true);
  });

  it("flags a manager who is not above the report, and clears it", () => {
    const [lo, hi] = [...seed.people].sort((a, b) => a.grade - b.grade);
    let s = started();
    s = go(s, { op: "manager", draftId: "draft-1", personId: hi!.id,
      managerId: lo!.id });
    expect(analyse(seed, draftOf(s), settings, ctx).conflicts.some(
      (c) => c.personId === hi!.id && c.kind === "manager-grade"))
      .toBe(true);
    s = go(s, { op: "manager", draftId: "draft-1", personId: hi!.id,
      managerId: hi!.managerId });
    expect(analyse(seed, draftOf(s), settings, ctx).conflicts.some(
      (c) => c.personId === hi!.id && c.kind === "manager-grade"))
      .toBe(false);
  });
});

describe("a draft never touches live data", () => {
  const live = () => JSON.stringify([seed, d.headline(),
    approvalItems(d, base()), d.team.chart()], (_k, v) =>
    typeof v === "bigint" ? String(v) : v);

  it("leaves the headline, the approvals and the org chart as they were",
    () => {
      const before = live();
      let s = started();
      const dr = draftOf(s);
      const p = seed.people[3]!;
      const ops: IntelOp[] = [
        { op: "move", draftId: dr.id, personId: p.id,
          unitId: dr.units.find((u) => u.id !== dr.assign[p.id])!.id },
        { op: "redundant", draftId: dr.id, personId: p.id, on: true },
        { op: "share", draftId: dr.id, on: true },
        { op: "add-unit", draftId: dr.id, name: "New" },
        { op: "settings", patch: { targetBps: 5000 } },
        { op: "flag", id: "intel.pay-equity", on: false }];
      for (const op of ops) s = go(s, op);
      expect(live()).toBe(before);
      expect(approvalItems(d, s)).toEqual(approvalItems(d, base()));
      resetFlags();
    });
});

describe("who sees what", () => {
  it("HR edits, the GM reads in full, the chairman reads totals", () => {
    const hr = { role: "hr", readOnly: false } as const;
    const gm = { role: "gm", readOnly: false } as const;
    const chair = { role: "gm", readOnly: true } as const;
    const it = { role: "it", readOnly: false } as const;
    expect([isHr(hr), isHr(gm), isHr(chair), isHr(it)])
      .toEqual([true, false, false, false]);
    expect([isOffice(hr), isOffice(gm), isOffice(chair), isOffice(it)])
      .toEqual([true, true, false, false]);
    expect(readsSharedInFull(gm)).toBe(true);
    expect(readsSharedTotals(chair)).toBe(true);
    expect(readsShared(hr)).toBe(false);
    expect(readsShared(it)).toBe(false);
  });

  it("the chairman's totals document names no one", () => {
    const p = seed.people.find((x) => !x.uaeNational)!;
    let s = go(started(), { op: "redundant", draftId: "draft-1",
      personId: p.id, on: true });
    s = go(s, { op: "share", draftId: "draft-1", on: true });
    const out = analyse(seed, draftOf(s), settings, ctx);
    const text = JSON.stringify(mergeDoc(draftOf(s), out, seed, asOf,
      false), (_k, v) => typeof v === "bigint" ? String(v) : v);
    for (const x of seed.people) expect(text).not.toContain(x.name);
    const full = JSON.stringify(mergeDoc(draftOf(s), out, seed, asOf,
      true), (_k, v) => typeof v === "bigint" ? String(v) : v);
    expect(full).toContain(p.name);
    expect(text).not.toMatch(FORBIDDEN);
  });
});

describe("the audit trail carries no names", () => {
  it("every step's line holds counts and ids only", () => {
    let s = started();
    const dr = draftOf(s);
    const p = seed.people[5]!;
    const ops: IntelOp[] = [
      { op: "draft-new", name: p.name, on: asOf, ...startDraft(seed) },
      { op: "move", draftId: dr.id, personId: p.id,
        unitId: dr.units.find((u) => u.id !== dr.assign[p.id])!.id },
      { op: "redundant", draftId: dr.id, personId: p.id, on: true },
      { op: "manager", draftId: dr.id, personId: p.id, managerId: null },
      { op: "share", draftId: dr.id, on: true },
      { op: "proposal", kind: "pay-equity", title: "Close the gap",
        summary: "x", monthlyFils: 100n, by: "emp-001", on: asOf }];
    for (const op of ops) {
      const a = { type: "intel" as const, ...op };
      const next = reduce(s, a);
      const e = auditFor(a, s, d);
      expect(e, op.op).not.toBeNull();
      const text = JSON.stringify(e);
      for (const x of seed.people) {
        if (x.id === e!.actorId) continue;
        expect(text).not.toContain(x.name);
        expect(text).not.toContain(x.id);
      }
      expect(text).not.toContain("personId\":\"emp");
      expect(text).not.toMatch(/AED|Test"/);
      expect(e!.subject.personId ?? null).toBeNull();
      s = next;
    }
    expect(auditFor({ type: "intel", op: "move", draftId: "zz",
      personId: p.id, unitId: "u" }, s, d)).not.toBeNull();
  });
});

describe("registration", () => {
  it("a module that is off leaves no link, and returns when switched on",
    () => {
      const ids = (role: "hr" | "gm") => areasFor(role).map((a) => a.id)
        .filter((x) => x.startsWith("intel."));
      expect(ids("hr")).toEqual(expect.arrayContaining(["intel.whatif",
        "intel.org-merge", "intel.emiratisation", "intel.pay-equity",
        "intel.settings"]));
      expect(ids("gm")).toEqual(expect.arrayContaining(["intel.whatif",
        "intel.org-merge-shared", "intel.emiratisation",
        "intel.pay-equity"]));
      expect(ids("gm")).not.toContain("intel.org-merge");
      expect(ids("gm")).not.toContain("intel.settings");
      const s = go(base(), { op: "flag", id: "intel.pay-equity",
        on: false });
      expect(moduleOn("intel.pay-equity")).toBe(false);
      expect(ids("hr")).not.toContain("intel.pay-equity");
      go(s, { op: "flag", id: "intel.pay-equity", on: true });
      expect(ids("hr")).toContain("intel.pay-equity");
      resetFlags();
    });

  it("IT, managers and employees reach none of it", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      // intel.knowledge (the leaver wiki) is open to managers by design.
      // Only the workforce family: other families have staff areas.
      expect(areasFor(role).filter((a) => new RegExp("^intel\\.(whatif|"
        + "org-merge|emiratisation|pay-equity|settings)").test(a.id)))
        .toEqual([]);
    }
  });

  it("the chairman reaches the shared totals only", () => {
    const seat = { role: "gm" as const, grants: ["chairman_readonly" as
      const], readOnly: true };
    expect(areasFor(seat).map((a) => a.id).filter((x) =>
      x.startsWith("intel."))).toEqual(["intel.org-merge-shared",
      "intel.latency", "intel.bus-factor"]);
  });

  it("every area that shows a person's pay is in PERSON_PAY", () => {
    for (const id of ["intel.whatif", "intel.org-merge",
      "intel.pay-equity"]) expect(PERSON_PAY).toContain(id);
  });
});
