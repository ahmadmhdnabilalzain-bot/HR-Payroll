import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { openApprovals } from "../../src/demo/approvals";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import type { FleetDraft } from "../../src/demo/fleet-state";
import { figures } from "../../src/demo/figures";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { blankSheet } from "../../src/fleet/Checklist";
import { carCosts, driverCosts } from "../../src/fleet/costs";
import { fineById, world, type FineView } from "../../src/fleet/model";
import { allReminders, dueReminders } from "../../src/fleet/reminders";
import { resolveItem } from "../../src/item/resolve";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor } from "../../src/nav/registry";
import { isDecision } from "../../src/nav/short";
import { fleetNotes, forFleetCount } from "../../src/fleet/work";
import {
  chargeViews,
  seesFine,
  seesVehicle,
  visibleCharges,
  visibleFines,
  visibleVehicles,
} from "../../src/fleet/see";
import { expiryFeed, expiryFor } from "../../src/people/expiry/model";
import { findMoney } from "../../src/ui/moneyScan";

const d = buildDemoData();
const at = (role: Role): DemoState => ({ ...INITIAL, role });
const ME: Record<Role, string> = { hr: personFor(d, "hr"),
  gm: personFor(d, "gm"), manager: personFor(d, "manager"),
  employee: personFor(d, "employee"), it: personFor(d, "it") };
const DAY = d.people.asOf;

/** One log entry as the person in `role` would make it. */
const log = (s: DemoState, role: Role, e: Record<string, unknown>)
  : DemoState => reduce({ ...s, role }, { type: "fleet-log", event: {
  ...e, by: ME[role], role, on: DAY } as unknown as FleetDraft });

const fine = (s: DemoState, id: string): FineView =>
  fineById(world(d, s), id)!;
const ignoredFor = (s: DemoState): string[] =>
  world(d, s).ignored.map((x) => x.why);

describe("fleet: the roles in this demo", () => {
  it("has the people the tests rely on", () => {
    expect(ME.employee).toBe("emp-017");
    expect(ME.manager).toBe("emp-016");
    expect(ME.gm).toBe("emp-001");
  });
});

describe("expiry feed integration", () => {
  const hr = at("hr");
  it("puts every car's registration and insurance in the one feed", () => {
    const rows = expiryFeed(d, hr).filter((r) =>
      r.kind === "vehicle-registration" || r.kind === "vehicle-insurance");
    expect(rows).toHaveLength(14);
    expect(d.expiry.feed().map((r) => r.id)).toContain("veh-reg-003");
    expect(d.expiry.kindWord["vehicle-registration"])
      .toBe("Vehicle registration");
  });

  it("never reaches a person's papers (no holder on the row)", () => {
    const mine = expiryFor(d, at("employee"));
    expect(mine.some((r) => r.kind.startsWith("vehicle"))).toBe(false);
    expect(d.documents().some((x) => x.id.startsWith("veh-"))).toBe(false);
  });

  it("opens as an item page for HR and the GM, not for staff or IT", () => {
    const c = (role: Role) => ({ d, s: at(role), time: null });
    expect(resolveItem(c("hr"), "expiry", "veh-reg-003").status).toBe("ok");
    expect(resolveItem(c("gm"), "expiry", "veh-reg-003").status).toBe("ok");
    for (const role of ["employee", "it", "manager"] as const) {
      expect(resolveItem(c(role), "expiry", "veh-reg-003").status)
        .toBe("denied");
    }
  });

  it("leaves Waiting for a decision and the figures alone", () => {
    expect(d.headline().approvalsPending).toBe(4);
    // Vehicle rows are in the feed already: the open approvals are
    // exactly what the package gave before any fleet step.
    const open = openApprovals(d, hr).map((a) => a.id);
    const stepped = log(hr, "hr", { kind: "pay", fineId: "fine-001" });
    expect(openApprovals(d, stepped).map((a) => a.id)).toEqual(open);
  });
});

describe("the driver at the time, found by the system", () => {
  const s = at("hr");
  const who = (id: string): string | null => fine(s, id).driverId;

  it("links each fine to whoever held the car then", () => {
    expect(who("fine-001")).toBe("emp-017");
    expect(who("fine-002")).toBe("emp-018");
    expect(who("fine-005")).toBe("emp-020");
    expect(who("fine-009")).toBe("emp-015");
  });

  it("has no driver on record for the overnight gap and stays new", () => {
    const f = fine(s, "fine-003");
    expect(f.driverId).toBeNull();
    expect(f.how).toBe("none");
    expect(f.status).toBe("new");
    expect(f.notifiedOn).toBeNull();
  });

  it("tells the driver by itself and sets the status", () => {
    const f = fine(s, "fine-001");
    expect(f.status).toBe("driver-notified");
    expect(f.notifiedOn).toBe(f.fine.receivedOn);
    expect(fine(s, "fine-002").status).toBe("closed");
  });

  it("keeps an old fine with its old driver after the car changes hands",
    () => {
      let n = log(s, "hr", { kind: "return", vehicleId: "veh-004",
        at: `${DAY}T09:30`, sheet: blankSheet() });
      n = log(n, "hr", { kind: "assign", vehicleId: "veh-004",
        employeeId: "emp-021", at: `${DAY}T10:00`, use: "business",
        sheet: blankSheet() });
      expect(world(d, n).vehicles.find((v) => v.id === "veh-004")!
        .holder?.employeeId).toBe("emp-021");
      expect(fine(n, "fine-006").driverId).toBe("emp-020");
      expect(fine(n, "fine-005").driverId).toBe("emp-020");
    });

  it("lets HR pick a driver only where none is on record", () => {
    let n = log(s, "hr", { kind: "driver", fineId: "fine-001",
      employeeId: "emp-021" });
    expect(fine(n, "fine-001").driverId).toBe("emp-017");
    expect(ignoredFor(n)).toContain("a driver is on record already");
    n = log(s, "hr", { kind: "driver", fineId: "fine-003",
      employeeId: "emp-018" });
    const f = fine(n, "fine-003");
    expect(f.driverId).toBe("emp-018");
    expect(f.how).toBe("picked");
    expect(f.status).toBe("driver-notified");
    n = log(s, "employee", { kind: "driver", fineId: "fine-003",
      employeeId: "emp-017" });
    expect(fine(n, "fine-003").driverId).toBeNull();
  });

  it("finds a driver for tolls and parking the same way", () => {
    const w = world(d, s);
    const c = chargeViews(d, w);
    expect(c.find((x) => x.charge.at === "2026-10-22T12:35")!.driverId)
      .toBe("emp-017");
    expect(c.find((x) => x.charge.at === "2026-10-04T08:12")!.driverId)
      .toBe("emp-001");
  });
});

describe("the driving licence rule holds against a raw action", () => {
  const give = (s: DemoState, who: string, car = "veh-007") =>
    log(s, "hr", { kind: "assign", vehicleId: car, employeeId: who,
      at: `${DAY}T10:00`, use: "business", sheet: blankSheet() });
  const holder = (s: DemoState, car = "veh-007") =>
    world(d, s).vehicles.find((v) => v.id === car)!.holder;

  it("refuses an ended licence and a missing one", () => {
    let n = give(at("hr"), "emp-018");
    expect(holder(n)).toBeNull();
    expect(ignoredFor(n)).toContain(
      "The driving licence on file has ended.");
    n = give(at("hr"), "emp-019");
    expect(holder(n)).toBeNull();
    expect(ignoredFor(n)).toContain(
      "No driving licence on file for this person.");
  });

  it("gives the car to a valid licence once, with the checklist", () => {
    const n = give(at("hr"), "emp-021");
    expect(holder(n)?.employeeId).toBe("emp-021");
    expect(holder(n)?.handover.keys).toBe(2);
    const again = give(n, "emp-022");
    expect(holder(again)?.employeeId).toBe("emp-021");
    expect(ignoredFor(again)).toContain(
      "The car is held by someone: take it back first.");
  });

  it("refuses a person who already holds a car, a workshop car and a "
    + "non-officer", () => {
    expect(ignoredFor(give(at("hr"), "emp-017"))).toContain(
      "This person already holds a car.");
    expect(ignoredFor(give(at("hr"), "emp-021", "veh-006"))).toContain(
      "The car is not in service.");
    const n = log(at("employee"), "employee", { kind: "assign",
      vehicleId: "veh-007", employeeId: "emp-021", at: `${DAY}T10:00`,
      use: "business", sheet: blankSheet() });
    expect(holder(n)).toBeNull();
  });

  it("lets the holder hand the car in, and no one else", () => {
    const base = at("hr");
    const mine = log(base, "employee", { kind: "return",
      vehicleId: "veh-003", at: `${DAY}T17:00`, sheet: blankSheet() });
    expect(world(d, mine).vehicles.find((v) => v.id === "veh-003")!
      .holder).toBeNull();
    const other = log(base, "manager", { kind: "return",
      vehicleId: "veh-003", at: `${DAY}T17:00`, sheet: blankSheet() });
    expect(world(d, other).vehicles.find((v) => v.id === "veh-003")!
      .holder?.employeeId).toBe("emp-017");
  });

  it("keeps an odometer from going back and records a service", () => {
    let n = log(at("hr"), "hr", { kind: "odometer", vehicleId: "veh-003",
      km: 100 });
    expect(world(d, n).vehicles.find((v) => v.id === "veh-003")!.odometerKm)
      .toBe(71840);
    n = log(at("hr"), "hr", { kind: "service", vehicleId: "veh-003",
      km: 71900, amount: fils(150000n), note: "Service" });
    const v = world(d, n).vehicles.find((x) => x.id === "veh-003")!;
    expect(v.lastServiceKm).toBe(71900);
    expect(allReminders(d, world(d, n)).find((r) =>
      r.id === "svc-veh-003")!.due).toBe(false);
    expect(allReminders(d, world(d, at("hr"))).find((r) =>
      r.id === "svc-veh-003")!.due).toBe(true);
  });
});

describe("pay by company: a payable that needs a sign-off", () => {
  const ask = (s = at("hr"), id = "fine-001") =>
    log(s, "hr", { kind: "pay", fineId: id });

  it("is not paid until the General manager signs it off", () => {
    const n = ask();
    const f = fine(n, "fine-001");
    expect(f.payable?.state).toBe("waiting");
    expect(f.status).toBe("driver-notified");
    expect(f.waiting).toBe("payable");
    expect(world(d, n).payables).toHaveLength(1);
    expect(world(d, n).payables[0]!.payee).toBe("Abu Dhabi Police");
  });

  it("ignores a sign-off by its maker or by anyone but the GM", () => {
    let n = log(ask(), "hr", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "sign" });
    expect(fine(n, "fine-001").status).toBe("driver-notified");
    n = log(n, "manager", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "sign" });
    n = log(n, "employee", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "sign" });
    expect(fine(n, "fine-001").payable?.state).toBe("waiting");
  });

  it("ignores a sign-off by the driver who owns the fine", () => {
    let n = log(at("hr"), "hr", { kind: "driver", fineId: "fine-003",
      employeeId: ME.gm });
    n = ask(n, "fine-003");
    n = log(n, "gm", { kind: "sign", fineId: "fine-003", of: "payable",
      verdict: "sign" });
    expect(fine(n, "fine-003").payable?.state).toBe("waiting");
  });

  it("becomes Paid by company only after the GM signs, then closes", () => {
    let n = log(ask(), "gm", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "sign" });
    const f = fine(n, "fine-001");
    expect(f.status).toBe("paid-by-company");
    expect(f.payable?.signer).toBe(ME.gm);
    n = log(n, "hr", { kind: "close", fineId: "fine-001" });
    expect(fine(n, "fine-001").status).toBe("closed");
    n = log(n, "hr", { kind: "recover", fineId: "fine-001" });
    expect(fine(n, "fine-001").recovery).toBeNull();
  });

  it("lets the GM decline, and HR ask again", () => {
    const refused = log(ask(), "gm", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "decline" });
    expect(fine(refused, "fine-001").payable?.state).toBe("waiting");
    let n = log(ask(), "gm", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "decline", reason: "Not the company's cost" });
    expect(fine(n, "fine-001").payable?.state).toBe("declined");
    expect(fine(n, "fine-001").payable?.declineReason).toBe(
      "Not the company's cost");
    expect(fine(n, "fine-001").status).toBe("driver-notified");
    n = ask(n);
    expect(fine(n, "fine-001").payable?.state).toBe("waiting");
  });

  it("is not a company cost until signed off", () => {
    const n = ask();
    const car = (s: DemoState) => carCosts(d, world(d, s)).find((c) =>
      c.vehicleId === "veh-003")!;
    const before = car(at("hr")).fines;
    expect(car(n).fines).toBe(before);
    const signed = log(n, "gm", { kind: "sign", fineId: "fine-001",
      of: "payable", verdict: "sign" });
    expect(car(signed).fines).toBe(fils(60000n));
    const who = driverCosts(d, world(d, signed)).find((c) =>
      c.employeeId === "emp-017")!;
    expect(who.fines).toBe(fils(60000n));
  });
});

describe("recovery from the employee is a proposal and nothing more", () => {
  const propose = (s = at("hr"), id = "fine-001") =>
    log(s, "hr", { kind: "recover", fineId: id });

  it("reads To recover and waits for a sign-off", () => {
    const f = fine(propose(), "fine-001");
    expect(f.status).toBe("to-recover");
    expect(f.recovery?.state).toBe("waiting");
    expect(f.waiting).toBe("recovery");
  });

  it("cannot be marked recovered before it is signed off", () => {
    let n = log(propose(), "hr", { kind: "recovered",
      fineId: "fine-001" });
    expect(fine(n, "fine-001").recovery?.state).toBe("waiting");
    n = log(n, "hr", { kind: "sign", fineId: "fine-001", of: "recovery",
      verdict: "sign" });
    expect(fine(n, "fine-001").recovery?.state).toBe("waiting");
  });

  it("needs a driver on record", () => {
    const n = propose(at("hr"), "fine-003");
    expect(fine(n, "fine-003").recovery).toBeNull();
  });

  it("is recovered only after the GM signs, and then only as a record",
    () => {
      let n = log(propose(), "gm", { kind: "sign", fineId: "fine-001",
        of: "recovery", verdict: "sign" });
      expect(fine(n, "fine-001").recovery?.state).toBe("signed");
      n = log(n, "hr", { kind: "recovered", fineId: "fine-001" });
      expect(fine(n, "fine-001").status).toBe("recovered");
    });

  it("changes no pay data, ever: the whole pay side stays equal", () => {
    const start = at("hr");
    let n = propose();
    n = log(n, "gm", { kind: "sign", fineId: "fine-001", of: "recovery",
      verdict: "sign" });
    n = log(n, "hr", { kind: "recovered", fineId: "fine-001" });
    const keep = (s: DemoState) => ({ ibans: s.ibans, resolved: s.resolved,
      decided: s.decided, salaryHolds: (s as { holds?: unknown }).holds,
      figures: figures(d, s), headline: d.headline(),
      approvals: openApprovals(d, s).length });
    expect(keep(n)).toEqual(keep(start));
    const { fleetLog: _a, nextFleet: _b, ...rest } = n;
    const { fleetLog: _c, nextFleet: _d, ...base } = start;
    expect(rest).toEqual(base);
  });

  it("carries the counsel flag in the audit line and amounts nowhere", () => {
    const s = at("hr");
    const line = auditFor({ type: "fleet-log", event: { kind: "recover",
      fineId: "fine-001", by: ME.hr, role: "hr", on: DAY } }, s, d);
    expect(line?.summary).toMatch(/counsel to confirm/i);
    expect(line?.summary).toMatch(/nothing is deducted/i);
  });

  it("cannot run alongside a payable", () => {
    const n = propose(log(at("hr"), "hr", { kind: "pay",
      fineId: "fine-001" }));
    expect(fine(n, "fine-001").recovery).toBeNull();
  });
});

describe("dispute", () => {
  it("halts payment and recovery, and the dispute can be closed", () => {
    let n = log(at("employee"), "employee", { kind: "dispute",
      fineId: "fine-001", note: "I was not driving", taskId: "t1" });
    expect(fine(n, "fine-001").status).toBe("disputed");
    n = log(n, "hr", { kind: "pay", fineId: "fine-001" });
    expect(fine(n, "fine-001").payable).toBeNull();
    n = log(n, "hr", { kind: "close", fineId: "fine-001" });
    expect(fine(n, "fine-001").status).toBe("closed");
  });

  it("is refused for someone else's fine", () => {
    const n = log(at("employee"), "employee", { kind: "dispute",
      fineId: "fine-002", note: "x", taskId: "t1" });
    expect(fine(n, "fine-002").dispute).toBeNull();
  });
});

describe("undo takes the entry off again", () => {
  it("restores the world", () => {
    const n = log(at("hr"), "hr", { kind: "pay", fineId: "fine-001" });
    const back = reduce(n, { type: "fleet-unlog", seq: 1 });
    expect(fine(back, "fine-001").payable).toBeNull();
    expect(back.fleetLog).toEqual([]);
  });
});

describe("who sees what", () => {
  const s = (role: Role) => at(role);
  const ids = (role: Role): string[] => visibleFines(d, s(role),
    world(d, s(role))).map((f) => f.id);

  it("HR and the GM see every fine and car", () => {
    for (const role of ["hr", "gm"] as const) {
      expect(ids(role)).toHaveLength(10);
      expect(visibleVehicles(d, s(role), world(d, s(role))))
        .toHaveLength(8);
    }
  });

  it("an employee sees only fines from while they held a car", () => {
    expect(ids("employee")).toEqual(["fine-001"]);
    const w = world(d, s("employee"));
    expect(seesFine(d, s("employee"), fineById(w, "fine-002")!))
      .toBe(false);
    expect(visibleVehicles(d, s("employee"), w).map((v) => v.id))
      .toEqual(["veh-003"]);
  });

  it("a new holder never sees an earlier holder's fines on the same car",
    () => {
      const w = world(d, s("employee"));
      const earlier = w.fines.filter((f) => f.vehicle.id === "veh-003" &&
        f.driverId !== "emp-017");
      expect(earlier.length).toBeGreaterThan(0);
      for (const f of earlier) {
        expect(seesFine(d, s("employee"), f)).toBe(false);
      }
      expect(visibleCharges(d, s("employee"), w).every((c) =>
        c.driverId === "emp-017")).toBe(true);
    });

  it("a manager sees their own and their team's, not a stranger's", () => {
    const list = ids("manager");
    expect(list).toContain("fine-007");
    expect(list).toContain("fine-001");
    expect(list).toContain("fine-005");
    expect(list).not.toContain("fine-004");
    expect(list).not.toContain("fine-009");
    expect(list).not.toContain("fine-003");
    const v = visibleVehicles(d, s("manager"), world(d, s("manager")))
      .map((x) => x.id);
    expect(v).toEqual(expect.arrayContaining(["veh-005", "veh-003",
      "veh-004"]));
    expect(v).not.toContain("veh-001");
  });

  it("the IT manager sees nothing and cannot open the pages", () => {
    const w = world(d, s("it"));
    expect(visibleFines(d, s("it"), w)).toEqual([]);
    expect(w.vehicles.some((v) => seesVehicle(d, s("it"), v))).toBe(false);
    expect(visibleCharges(d, s("it"), w)).toEqual([]);
    for (const [type, id] of [["fine", "fine-001"],
      ["vehicle", "veh-003"], ["fleet-reminder", "svc-veh-003"]] as const) {
      expect(resolveItem({ d, s: s("it"), time: null }, type, id).status)
        .toBe("denied");
    }
    expect(forFleetCount(d, s("it"))).toBe(0);
    expect(fleetNotes(d, s("it"))).toEqual([]);
  });

  it("item pages follow the same rules", () => {
    const c = (role: Role) => ({ d, s: s(role), time: null });
    expect(resolveItem(c("employee"), "fine", "fine-001").status)
      .toBe("ok");
    expect(resolveItem(c("employee"), "fine", "fine-002").status)
      .toBe("denied");
    expect(resolveItem(c("employee"), "vehicle", "veh-003").status)
      .toBe("ok");
    expect(resolveItem(c("employee"), "vehicle", "veh-001").status)
      .toBe("denied");
    expect(resolveItem(c("manager"), "fine", "fine-005").status)
      .toBe("ok");
    expect(resolveItem(c("manager"), "fine", "fine-004").status)
      .toBe("denied");
    expect(resolveItem(c("hr"), "fine", "fine-004").status).toBe("ok");
    expect(resolveItem(c("employee"), "fleet-reminder", "svc-veh-003")
      .status).toBe("denied");
  });
});

describe("the Fleet counter is its own", () => {
  const areas = ["fleet.vehicles", "fleet.fines", "fleet.reminders",
    "fleet.mine", "fleet.report"];

  it("is not a decision and never moves the headline", () => {
    for (const id of areas) {
      const a = ALL_AREAS.find((x) => x.id === id)!;
      expect(isDecision(a), id).toBe(false);
    }
  });

  it("counts what each role has to act on", () => {
    expect(forFleetCount(d, at("hr"))).toBeGreaterThan(5);
    expect(forFleetCount(d, at("gm"))).toBe(0);
    expect(forFleetCount(d, at("employee"))).toBe(1);
  });

  it("gives the GM the sign-offs and leaves approvals at 4", () => {
    let n = log(at("hr"), "hr", { kind: "pay", fineId: "fine-001" });
    n = log(n, "hr", { kind: "recover", fineId: "fine-004" });
    expect(forFleetCount(d, { ...n, role: "gm" })).toBe(2);
    expect(openApprovals(d, n).map((a) => a.id))
      .toEqual(openApprovals(d, at("hr")).map((a) => a.id));
    expect(openApprovals(d, { ...n, role: "gm" }).map((a) => a.id))
      .toEqual(openApprovals(d, at("gm")).map((a) => a.id));
    expect(d.headline().approvalsPending).toBe(4);
    expect(figures(d, n)).toEqual(figures(d, at("hr")));
  });

  it("leaves the panel's Waiting for a decision where it was", () => {
    const waiting = (s: DemoState): number => areasFor(s.role)
      .filter(isDecision).reduce((n, a) => n +
        (a.count?.({ data: d, state: s }) ?? 0), 0);
    const hr = at("hr");
    let n = log(hr, "hr", { kind: "pay", fineId: "fine-001" });
    n = log(n, "hr", { kind: "recover", fineId: "fine-004" });
    n = log(n, "hr", { kind: "driver", fineId: "fine-003",
      employeeId: "emp-018" });
    expect(waiting(n)).toBe(waiting(hr));
    // The owner's "4" is the headline's own figure (the panel sum counts
    // every area's open items), so both are held.
    expect(d.headline().approvalsPending).toBe(4);
    expect(waiting({ ...n, role: "gm" })).toBe(waiting(at("gm")));
  });

  it("writes no amount to the audit trail", () => {
    const s = at("hr");
    for (const kind of ["pay", "recover", "close", "ack"] as const) {
      const line = auditFor({ type: "fleet-log", event: {
        kind, fineId: "fine-001", by: ME.hr, role: "hr", on: DAY } as
        FleetDraft }, s, d);
      expect([...findMoney(line?.summary ?? "")]).toEqual([]);
      expect(line?.subject.type).toBe("fine");
      expect(line?.subject.personId).toBe("emp-017");
    }
  });
});

describe("reminders and the bell", () => {
  const w = world(d, at("hr"));
  const due = (s = at("hr")) => dueReminders(d, world(d, s)).map((r) =>
    r.id);

  it("makes the reminders the rules promise", () => {
    expect(due()).toEqual(expect.arrayContaining(["reg-veh-003",
      "reg-veh-006", "ins-veh-004", "svc-veh-003", "svc-veh-006",
      "disc-fine-007", "disc-fine-001", "lic-emp-020"]));
    expect(due()).not.toContain("ins-veh-001");
    expect(due()).not.toContain("disc-fine-002");
    expect(allReminders(d, w).every((r) => !r.id.endsWith("veh-008")))
      .toBe(true);
  });

  it("stops reminding about a fine once it is settled", () => {
    const n = log(log(at("hr"), "hr", { kind: "pay", fineId: "fine-007" }),
      "gm", { kind: "sign", fineId: "fine-007", of: "payable",
        verdict: "sign" });
    expect(due(n)).not.toContain("disc-fine-007");
  });

  it("tells the driver, and tells HR of a fine with no driver", () => {
    const mine = fleetNotes(d, at("employee")).map((x) => x.id);
    expect(mine).toContain("fleet-fine:fine-001");
    expect(mine).not.toContain("fleet-fine:fine-002");
    const hr = fleetNotes(d, at("hr")).map((x) => x.id);
    expect(hr).toContain("fleet-nodriver:fine-003");
    expect(hr.some((x) => x.startsWith("fleet-due:"))).toBe(true);
    for (const n of fleetNotes(d, at("employee"))) {
      expect([...findMoney(`${n.title} ${n.body}`)]).toEqual([]);
    }
  });

  it("opens a record page for a reminder and says when it is done", () => {
    const c = { d, s: at("hr"), time: null };
    const r = resolveItem(c, "fleet-reminder", "svc-veh-003");
    expect(r.status === "ok" && r.model.state).toBe("open");
    const done = resolveItem({ ...c, s: log(at("hr"), "hr", {
      kind: "service", vehicleId: "veh-003", km: 71900,
      amount: fils(100000n), note: "" }) }, "fleet-reminder",
    "svc-veh-003");
    expect(done.status === "ok" && done.model.state).toBe("done");
  });
});

describe("costs", () => {
  it("adds fuel, service, tolls and parking per car and per driver", () => {
    const w = world(d, at("hr"));
    const car = carCosts(d, w).find((c) => c.vehicleId === "veh-004")!;
    expect(car.parking).toBe(fils(1600n));
    expect(car.total).toBe(fils(car.fuel + car.service + car.repair +
      car.other + car.tolls + car.parking + car.fines));
    const drv = driverCosts(d, w).find((c) => c.employeeId === "emp-017")!;
    expect(drv.parking).toBe(fils(1200n));
    expect(drv.open).toBe(fils(60000n));
  });

  it("counts a car's workshop repair under repair", () => {
    const w = world(d, at("hr"));
    expect(carCosts(d, w).find((c) => c.vehicleId === "veh-006")!.repair)
      .toBe(fils(230000n));
  });
});
