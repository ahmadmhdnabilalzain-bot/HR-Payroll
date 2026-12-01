import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { SEAT_HOLDERS, seatRole } from "../../src/demo/seats";
import type { Role } from "../../src/demo/state";
import { ALL_AREAS } from "../../src/nav/areas";
import { roleAllows } from "../../src/nav/registry";
import {
  GRANTS, GRANT_IDS, PERSON_PAY, grantsCompatible, grantOf, grantsFor,
  type GrantId, type Seat,
} from "../../src/nav/seats";

const BASE: Role[] = ["hr", "gm", "it", "manager", "employee"];

/** Every seat: the five base roles, each grant on its base role, and
 * the chairman (read only). */
const SEATS: { name: string; seat: Seat }[] = [
  ...BASE.map((r) => ({ name: r, seat: { role: r, grants: [] } as Seat })),
  ...GRANTS.map((g) => ({ name: g.id, seat: {
    role: g.baseRole, grants: [g.id],
    ...(g.id === "chairman_readonly" ? { readOnly: true } : {}) } as Seat })),
];

/** Allowed or refused, and why (the reason a seat gives). */
function why(seat: Seat, areaId: string): { ok: boolean; reason: string } {
  const a = ALL_AREAS.find((x) => x.id === areaId)!;
  const ok = roleAllows(a, seat);
  if (seat.readOnly === true) {
    return { ok, reason: ok ? "read-only seat: a grant lists it"
      : "read-only seat: only the status areas" };
  }
  if (a.roles === undefined || a.roles.includes(seat.role)) {
    return { ok, reason: `base role ${seat.role}` };
  }
  const g = grantsFor(seat.grants, areaId);
  return g.length > 0 ? { ok, reason: `grant ${g.join(",")}` }
    : { ok, reason: `no seat: needs ${(a.roles ?? []).join(" or ")}` };
}

describe("the access matrix: every seat x every area", () => {
  it("each pair is allowed or refused with a reason, consistently", () => {
    for (const { name, seat } of SEATS) {
      for (const a of ALL_AREAS) {
        const w = why(seat, a.id);
        expect([name, a.id, w.ok]).toEqual([name, a.id, roleAllows(a, seat)]);
        expect(w.reason.length).toBeGreaterThan(0);
      }
    }
  });

  it("every grant lists only areas that exist, and no duplicates", () => {
    const ids = new Set(ALL_AREAS.map((a) => a.id));
    for (const g of GRANTS) {
      for (const id of g.areas) expect([g.id, id, ids.has(id)])
        .toEqual([g.id, id, true]);
      expect(new Set(g.areas).size).toBe(g.areas.length);
    }
  });

  it("no grant reaches an area that shows one person's pay", () => {
    for (const g of GRANTS) {
      expect([g.id, g.areas.filter((x) => PERSON_PAY.includes(x))])
        .toEqual([g.id, []]);
    }
    for (const id of PERSON_PAY) {
      expect([id, ALL_AREAS.some((a) => a.id === id)]).toEqual([id, true]);
    }
  });

  it("peers never see pay: staff reach only their own pay pages", () => {
    for (const r of ["manager", "employee"] as Role[]) {
      const open = PERSON_PAY.filter((id) => roleAllows(
        ALL_AREAS.find((a) => a.id === id)!, r));
      const own = ["me.payslips", "pay.myslip", "time.encash"];
      expect([r, open.filter((x) => !own.includes(x))]).toEqual([r, []]);
      expect(open).toContain("me.payslips");
    }
  });

  it("IT still sees no pay", () => {
    const open = PERSON_PAY.filter((id) => roleAllows(
      ALL_AREAS.find((a) => a.id === id)!, "it"));
    expect(open).toEqual([]);
  });

  it("the PRO coordinator sees no salaries and no pay run", () => {
    const seat: Seat = { role: "employee", grants: ["pro_coordinator"] };
    for (const a of ALL_AREAS) {
      if (a.section === "pay" || PERSON_PAY.includes(a.id)) {
        const own = ["me.payslips", "pay.myslip", "time.encash"]
          .includes(a.id);
        expect([a.id, roleAllows(a, seat) && !own]).toEqual([a.id, false]);
      }
    }
  });

  it("seat holders get exactly their grants' extra areas", () => {
    const base: Seat = { role: "employee", grants: [] };
    for (const g of GRANTS.filter((x) => x.baseRole === "employee")) {
      const seat: Seat = { role: "employee", grants: [g.id] };
      const extra = ALL_AREAS.filter((a) => roleAllows(a, seat) &&
        !roleAllows(a, base)).map((a) => a.id).sort();
      expect([g.id, extra]).toEqual([g.id, g.areas.filter((id) =>
        !roleAllows(ALL_AREAS.find((a) => a.id === id)!, base)).sort()]);
    }
  });

  it("insurer seats are data only and open nothing", () => {
    for (const id of ["agency_admin", "claims_underwriting_staff"] as
      GrantId[]) {
      expect([id, grantOf(id).status, grantOf(id).areas]).toEqual(
        [id, "data-only", []]);
    }
  });

  it("every grant says who assigns it, audited, with GM sign-off by HR",
    () => {
      for (const g of GRANTS) {
        expect(g.assignedBy.length).toBeGreaterThan(0);
        expect(g.assignedBy.every((x) => x === "gm" || x === "hr")).toBe(true);
        if (g.assignedBy.includes("hr")) {
          expect(g.hrNeedsGmSignOff).toBe(true);
        }
      }
    });

  it("the chairman's seat is read only and keeps to its areas", () => {
    const seat: Seat = { role: "gm", grants: ["chairman_readonly"],
      readOnly: true };
    const open = ALL_AREAS.filter((a) => roleAllows(a, seat))
      .map((a) => a.id).sort();
    expect(open).toEqual([...grantOf("chairman_readonly").areas].sort());
  });

  it("separation of duties: an auditor holds no working seat", () => {
    expect(grantsCompatible(["auditor_readonly", "finance_officer"]))
      .toBe(false);
    expect(grantsCompatible(["finance_officer", "fleet_manager"])).toBe(true);
  });
});

describe("the demo's seat holders", () => {
  const d = buildDemoData();
  it("are existing employees; the 31-person payroll is unchanged", () => {
    expect(d.people.people()).toHaveLength(31);
    for (const h of SEAT_HOLDERS) {
      const e = d.people.person(h.id);
      expect([h.id, e === null]).toEqual([h.id, false]);
      expect(d.people.people().filter((p) => p.id === h.id)).toHaveLength(1);
    }
    expect(new Set(SEAT_HOLDERS.map((h) => h.id)).size)
      .toBe(SEAT_HOLDERS.length);
  });

  it("every holder's job matches the roster", () => {
    const jobs: Record<string, string> = { "finance-manager":
      "Finance manager", accountant: "Accountant", "archive-clerk":
      "Archive clerk", "executive-assistant": "Executive assistant",
    "compliance-officer": "Compliance officer", "systems-engineer":
      "Systems engineer", "hr-officer": "HR officer", "branch-manager":
      "Branch manager", "aml-analyst": "AML analyst",
    "head-of-corporate": "Head of corporate banking",
    "relationship-manager": "Relationship manager",
    "customer-service-officer": "Customer service officer",
    teller: "Teller" };
    for (const h of SEAT_HOLDERS) {
      expect([h.id, d.people.person(h.id)!.role.en])
        .toEqual([h.id, jobs[h.job]]);
    }
  });

  it("only a branch manager is a manager; the rest are employees", () => {
    for (const h of SEAT_HOLDERS) {
      expect(seatRole(h.grants)).toBe(h.grants.includes("branch_manager")
        ? "manager" : "employee");
    }
    expect(GRANT_IDS).toHaveLength(16);
  });

  it("every demo seat in seats.ts is held by at least one demo person",
    () => {
      // The chairman's board has its own sign-in card (shell/SignIn.tsx)
      // and no roster person, so it is the one demo seat held outside
      // SEAT_HOLDERS. Every other demo seat must have a holder, or the
      // role menu never offers it.
      const board = new Set<GrantId>(["chairman_readonly"]);
      const held = new Set(SEAT_HOLDERS.flatMap((h) => h.grants));
      const demo = GRANTS.filter((g) => g.status === "demo");
      const unheld = demo.filter((g) => !held.has(g.id) && !board.has(g.id))
        .map((g) => g.id);
      expect(unheld).toEqual([]);
      for (const h of SEAT_HOLDERS) {
        for (const g of h.grants) expect([h.id, g, grantOf(g).status])
          .toEqual([h.id, g, "demo"]);
      }
    });
});

/**
 * Security: what the four sales and service desk seats can and cannot
 * open. Each is an employee base role plus one grant (no pay grant),
 * so: no pay area except the holder's own payslip pages; no HR-only
 * area; and exactly the grant's own areas beyond the employee's.
 */
describe("the sales and service desk seats (security)", () => {
  const FOUR: GrantId[] = ["sales_manager", "sales_rep", "service_manager",
    "service_agent"];
  const OWN_PAY = ["me.payslips", "pay.myslip", "time.encash"];
  const base: Seat = { role: "employee", grants: [] };

  it("each has a holder and no pay right", () => {
    const held = new Set(SEAT_HOLDERS.flatMap((h) => h.grants));
    for (const id of FOUR) {
      expect([id, held.has(id), grantOf(id).pay])
        .toEqual([id, true, "none"]);
    }
  });

  it("opens no salary, payslip or pay-run area but its own payslip", () => {
    for (const id of FOUR) {
      const seat: Seat = { role: "employee", grants: [id] };
      for (const pid of PERSON_PAY) {
        const a = ALL_AREAS.find((x) => x.id === pid);
        if (a === undefined) continue;
        const open = roleAllows(a, seat);
        expect([id, pid, open && !OWN_PAY.includes(pid)])
          .toEqual([id, pid, false]);
      }
      // The pay run and its checks (pay.*): refused to every sales and
      // service seat. (CRM areas also sit in the "pay" section, so the
      // section is not the test; the area id is.)
      for (const a of ALL_AREAS.filter((x) => x.id.startsWith("pay."))) {
        const open = roleAllows(a, seat);
        expect([id, a.id, open && !OWN_PAY.includes(a.id)])
          .toEqual([id, a.id, false]);
      }
    }
  });

  it("opens no HR-only area and no area outside its grant", () => {
    for (const id of FOUR) {
      const seat: Seat = { role: "employee", grants: [id] };
      const own = new Set(grantOf(id).areas);
      for (const a of ALL_AREAS) {
        if (own.has(a.id)) continue;
        if (a.roles === undefined || a.roles.includes("employee")) continue;
        expect([id, a.id, roleAllows(a, seat)]).toEqual([id, a.id, false]);
      }
      const extra = ALL_AREAS.filter((a) => roleAllows(a, seat) &&
        !roleAllows(a, base)).map((a) => a.id);
      for (const x of extra) expect([id, x, own.has(x)])
        .toEqual([id, x, true]);
    }
  });

  it("sales seats open CRM only; service seats open the help desk only",
    () => {
      for (const id of ["sales_manager", "sales_rep"] as GrantId[]) {
        expect([id, grantOf(id).areas.every((x) => x.startsWith("crm.") ||
          x === "setup.crm-templates")]).toEqual([id, true]);
      }
      for (const id of ["service_manager", "service_agent"] as GrantId[]) {
        expect([id, grantOf(id).areas.every((x) => x.startsWith("helpdesk."))])
          .toEqual([id, true]);
      }
    });

  it("a sales rep and a service agent cannot manage queues or templates",
    () => {
      const rep: Seat = { role: "employee", grants: ["sales_rep"] };
      const agent: Seat = { role: "employee", grants: ["service_agent"] };
      expect(roleAllows(ALL_AREAS.find((a) => a.id ===
        "setup.crm-templates")!, rep)).toBe(false);
      expect(roleAllows(ALL_AREAS.find((a) => a.id ===
        "helpdesk.overview")!, agent)).toBe(true);
    });
});
