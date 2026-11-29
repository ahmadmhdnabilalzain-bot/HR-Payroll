import { describe, expect, it } from "vitest";
import {
  canCheckIn,
  canEditCompany,
  canNudge,
  canPlanFor,
  canSeeObjective,
  type Viewer,
} from "../../src/okr/access";

/** gm above manager above lead above emp; it is a separate branch. */
const LINE: Record<string, string[]> = { emp: ["lead", "mgr", "gm"],
  lead: ["mgr", "gm"], mgr: ["gm"], gm: [], itm: ["gm"], itst: ["itm", "gm"],
  hr: ["gm"] };
const as = (role: Viewer["role"], me: string, readOnly = false): Viewer =>
  ({ role, me, readOnly, chainOf: (id) => LINE[id] ?? [] });

const company = { level: "company", ownerId: "gm" } as const;
const dept = { level: "department", ownerId: "mgr" } as const;
const personal = { level: "personal", ownerId: "emp" } as const;
const see = (v: Viewer) => [company, dept, personal]
  .map((o) => canSeeObjective(v, o));

describe("who sees an objective", () => {
  it("shows company and department to all staff", () => {
    expect(see(as("employee", "other"))).toEqual([true, true, false]);
    expect(see(as("manager", "lead2"))).toEqual([true, true, false]);
  });
  it("shows a personal one to the person and the line manager chain", () => {
    expect(see(as("employee", "emp"))[2]).toBe(true);
    expect(see(as("manager", "lead"))[2]).toBe(true);
    expect(see(as("manager", "mgr"))[2]).toBe(true);
    expect(see(as("manager", "peer"))[2]).toBe(false);
  });
  it("shows everything to HR and the General manager", () => {
    expect(see(as("hr", "hr"))).toEqual([true, true, true]);
    expect(see(as("gm", "gm"))).toEqual([true, true, true]);
  });
  it("shows the IT role company objectives only, and its own", () => {
    expect(see(as("it", "itm"))).toEqual([true, false, false]);
    // Line management does not widen IT's view of the systems engineer.
    expect(canSeeObjective(as("it", "itm"), { level: "personal",
      ownerId: "itst" })).toBe(false);
    expect(canSeeObjective(as("it", "itm"), { level: "personal",
      ownerId: "itm" })).toBe(true);
  });
  it("hides personal objectives from the chairman", () => {
    expect(see(as("gm", "gm", true))).toEqual([true, true, false]);
  });
});

describe("who changes what", () => {
  const ob = { level: "personal" as const, ownerId: "emp",
    contributors: [] as string[] };
  const kr = { ownerId: "emp" };
  it("lets the owner, their manager chain and the GM check in", () => {
    expect(canCheckIn(as("employee", "emp"), kr, ob)).toBe(true);
    expect(canCheckIn(as("manager", "lead"), kr, ob)).toBe(true);
    expect(canCheckIn(as("gm", "gm"), kr, ob)).toBe(true);
  });
  it("does not let HR, IT, a peer or the chairman check in", () => {
    expect(canCheckIn(as("hr", "hr"), kr, ob)).toBe(false);
    expect(canCheckIn(as("it", "itm"), { ownerId: "itst" }, { ...ob,
      ownerId: "itst" })).toBe(false);
    expect(canCheckIn(as("employee", "peer"), kr, ob)).toBe(false);
    expect(canCheckIn(as("gm", "gm", true), kr, ob)).toBe(false);
  });
  it("lets a contributor check in on a shared objective only", () => {
    const shared = { level: "department" as const, ownerId: "mgr",
      contributors: ["emp"] };
    expect(canCheckIn(as("employee", "emp"), { ownerId: "mgr" }, shared))
      .toBe(true);
    expect(canCheckIn(as("employee", "emp"), { ownerId: "mgr" },
      { ...shared, level: "personal" })).toBe(false);
  });
  it("lets only the GM set company objectives, and never read only", () => {
    expect(canEditCompany(as("gm", "gm"))).toBe(true);
    expect(canEditCompany(as("hr", "hr"))).toBe(false);
    expect(canEditCompany(as("gm", "gm", true))).toBe(false);
    expect(canPlanFor(as("manager", "mgr"), "company", "gm")).toBe(false);
    expect(canPlanFor(as("employee", "emp"), "personal", "emp")).toBe(true);
    expect(canPlanFor(as("employee", "emp"), "personal", "lead"))
      .toBe(false);
  });
  it("lets a manager chain, HR and the GM nudge an owner", () => {
    expect(canNudge(as("manager", "lead"), "emp")).toBe(true);
    expect(canNudge(as("hr", "hr"), "emp")).toBe(true);
    expect(canNudge(as("employee", "emp"), "emp")).toBe(false);
    expect(canNudge(as("gm", "gm", true), "emp")).toBe(false);
  });
});
