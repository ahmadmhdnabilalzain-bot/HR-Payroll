import { describe, expect, it } from "vitest";
import { accessApprovals, accessChains } from "../../src/demo/access-chain";
import { decideAction, decisionsFor, mayDecide, undoAction }
  from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { DemoData } from "../../src/demo/data/types";
import {
  CHAIRMAN,
  otherStaff,
  parseSignedIn,
  personaOf,
  storedWord,
  withMe,
} from "../../src/demo/sign-in";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";

const base = buildDemoData();
const P = base.people.personas();

describe("demo sign-in", () => {
  it("reads the stored word: a persona's role or one of the staff", () => {
    const staff = otherStaff(base);
    expect(staff).toHaveLength(3);
    expect(parseSignedIn("hr", staff)).toEqual({ role: "hr", meId: null });
    expect(parseSignedIn(staff[0]!, staff))
      .toEqual({ role: "employee", meId: staff[0] });
    expect(parseSignedIn("emp-999", staff)).toBeNull();
    expect(parseSignedIn(null, staff)).toBeNull();
  });

  it("the chairman is the GM's view, read only, and on no payroll", () => {
    const c = parseSignedIn("chairman", []);
    expect(c).toEqual({ role: "gm", meId: null, readOnly: true,
      grants: ["chairman_readonly"] });
    expect(storedWord(c!)).toBe("chairman");
    const names = base.people.people().map((x) => x.name.en);
    expect(names).not.toContain(CHAIRMAN.name.en.replace(/^Dr\. /, ""));
    expect(names.some((n) => n.includes("Owais"))).toBe(false);
    const s = reduce(INITIAL, { type: "sign-in", role: "gm", meId: null,
      readOnly: true });
    expect(s.readOnly).toBe(true);
    expect(reduce(s, { type: "role", role: "hr" }).readOnly).toBe(false);
  });

  it("the HR persona is Fatima Al Ketbi, HR manager", () => {
    const e = base.employee(P.hrId);
    expect([e.name.en, e.role.en]).toEqual(["Fatima Al Ketbi",
      "HR manager"]);
  });

  it("other staff report to the manager persona", () => {
    for (const id of otherStaff(base)) {
      expect(base.people.person(id)?.approverId).toBe(P.managerId);
      expect(id).not.toBe(P.employeeId);
    }
  });

  it("signing in as one of the staff makes them 'me'", () => {
    const id = otherStaff(base)[0]!;
    const d = withMe(base, id);
    expect(personFor(d, "employee")).toBe(id);
    expect(personaOf(d, "employee")).toBe(P.employeeId);
    expect(personFor(d, "hr")).toBe(P.hrId);
  });

  it("sign-in and sign-out keep the story", () => {
    let s = reduce(INITIAL, { type: "sign-in", role: "employee",
      meId: null });
    s = reduce(s, { type: "task-done", id: "t1" });
    s = reduce(s, { type: "sign-out" });
    expect(s.signedIn).toBe(false);
    expect(s.tasksDone).toEqual(["t1"]);
  });
});

/** Runs an action as the provider does, collecting its audit line. */
function run(d: DemoData, s: DemoState, a: Action, log: string[])
  : DemoState {
  const entry = auditFor(a, s, d);
  if (entry !== null) log.push(`${d.employee(entry.actorId).name.en}|` +
    entry.summary);
  return reduce(s, a);
}

function raise(d: DemoData, who: string, log: string[]): DemoState {
  const s0: DemoState = { ...INITIAL, role: "employee", signedIn: true };
  return run(d, s0, { type: "req-new", draft: { kind: "access",
    employeeId: who, raisedOn: d.requests.asOf, values: {
      role: d.requests.requestableRoles[0]!.id, reason: "Cover" },
    by: who, role: "employee" } }, log);
}

const ROLES: Role[] = ["hr", "gm", "it", "manager", "employee"];
const deciders = (d: DemoData, s: DemoState): Role[] => {
  const a = accessApprovals(d, s)[0];
  return a === undefined ? [] : ROLES.filter((r) => mayDecide(d, r, a));
};

describe("request access or a role change: line manager, HR, IT", () => {
  for (const [label, who] of [["the employee persona", P.employeeId],
    ["one of the other staff", otherStaff(base)[1]!]] as const) {
    it(`walks the chain for ${label}, each step a named person`, () => {
      const d = withMe(base, who === P.employeeId ? null : who);
      const log: string[] = [];
      let s = raise(d, who, log);
      for (const role of ["manager", "hr", "it"] as Role[]) {
        expect(deciders(d, s)).toEqual([role]);
        const a = accessApprovals(d, s)[0]!;
        expect(decisionsFor(d, { ...s, role }).map((x) => x.id))
          .toContain(a.id);
        s = run(d, { ...s, role },
          decideAction(d, role, a, { verdict: "approve" }), log);
      }
      expect(accessApprovals(d, s)).toHaveLength(0);
      expect(accessChains(d, s)[0]!.chain.status).toBe("granted");
      const name = (id: string): string => d.employee(id).name.en;
      expect(log.map((l) => l.split("|")[0])).toEqual([name(who),
        name(P.managerId), name(P.hrId), name(P.itId)]);
      expect(log[1]).toContain("as Line manager (step 1 of 3)");
      expect(log[3]).toContain("as IT (step 3 of 3)");
    });
  }

  it("a decline at HR ends it; undo reopens HR's step", () => {
    const log: string[] = [];
    let s = raise(base, P.employeeId, log);
    const a1 = accessApprovals(base, s)[0]!;
    s = run(base, { ...s, role: "manager" },
      decideAction(base, "manager", a1, { verdict: "approve" }), log);
    const a2 = accessApprovals(base, s)[0]!;
    expect(a2.checkerId).toBe(P.hrId);
    s = run(base, { ...s, role: "hr" },
      decideAction(base, "hr", a2, { verdict: "decline",
        reason: "Not needed for this role." }), log);
    expect(accessChains(base, s)[0]!.chain.status).toBe("declined");
    expect(accessApprovals(base, s)).toHaveLength(0);
    s = run(base, s, undoAction(a2), log);
    expect(accessApprovals(base, s)[0]!.checkerId).toBe(P.hrId);
    expect(log.at(-1)).toMatch(/^Fatima Al Ketbi\|.*took back/);
  });
});
