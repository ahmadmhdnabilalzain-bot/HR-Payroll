import { describe, expect, it } from "vitest";
import {
  assignRefusal,
  buildDemoCompany,
  carOf,
  DRIVING_LICENCES,
  driverAt,
  expiryFeed,
  FLEET_ASSIGNMENTS,
  FLEET_CHARGES,
  FLEET_FINES,
  FLEET_VEHICLES,
  headline,
  heldNow,
  licenceOf,
  licenceState,
  mayDrive,
  serviceDue,
  type FleetAssignment,
} from "../src/index";

const c = buildDemoCompany();

const base = (over: Partial<FleetAssignment>): FleetAssignment => ({
  id: "a", vehicleId: "v", employeeId: "p1", from: "2026-03-03T08:30",
  to: "2026-06-01T16:30", use: "business", returned: null,
  handover: { condition: "good", note: "", photos: [], fuelQuarters: 4,
    keys: 2, accessories: [] }, ...over });

describe("driver at the time", () => {
  const list = [base({ id: "a1", employeeId: "p1" }),
    base({ id: "a2", employeeId: "p2", from: "2026-06-02T09:15",
      to: null })];

  it("counts the handover minute for the new holder, not the old", () => {
    expect(driverAt(list, "v", "2026-03-03T08:30")?.employeeId).toBe("p1");
    expect(driverAt(list, "v", "2026-03-03T08:29")).toBeNull();
    expect(driverAt(list, "v", "2026-06-01T16:29")?.employeeId).toBe("p1");
    // the return minute belongs to nobody: [from, to)
    expect(driverAt(list, "v", "2026-06-01T16:30")).toBeNull();
  });

  it("is null in a gap and before the first holder, never a guess", () => {
    expect(driverAt(list, "v", "2026-06-01T22:10")).toBeNull();
    expect(driverAt(list, "v", "2020-01-01T00:00")).toBeNull();
  });

  it("holds an open assignment until now", () => {
    expect(driverAt(list, "v", "2030-01-01T00:00")?.employeeId).toBe("p2");
    expect(heldNow(list, "v")?.employeeId).toBe("p2");
    expect(carOf(list, "p1")).toBeNull();
    expect(carOf(list, "p2")?.vehicleId).toBe("v");
  });

  it("ignores another car", () => {
    expect(driverAt(list, "other", "2026-04-01T10:00")).toBeNull();
  });
});

describe("the seeded fines", () => {
  const who = (id: string): string | null => {
    const f = FLEET_FINES.find((x) => x.id === id)!;
    return driverAt(FLEET_ASSIGNMENTS, f.vehicleId, f.at)?.employeeId ??
      null;
  };

  it("finds the driver at the time, not today's holder", () => {
    expect(who("fine-001")).toBe("emp-017");
    expect(who("fine-002")).toBe("emp-018");
    expect(who("fine-004")).toBe("emp-011");
    expect(who("fine-008")).toBe("emp-018");
    expect(who("fine-009")).toBe("emp-015");
    expect(who("fine-010")).toBe("emp-004");
  });

  it("leaves one with no driver on record (the overnight gap)", () => {
    expect(who("fine-003")).toBeNull();
  });

  it("gives every fine a car, a notice number and unique ids", () => {
    const ids = new Set(FLEET_FINES.map((f) => f.id));
    expect(ids.size).toBe(FLEET_FINES.length);
    for (const f of FLEET_FINES) {
      expect(FLEET_VEHICLES.some((v) => v.id === f.vehicleId)).toBe(true);
      expect(f.number).toMatch(/^ADP-26-\d{7}$/);
      expect(f.authority).toBe("Abu Dhabi Police");
    }
  });

  it("finds a driver for every toll and parking line that has one", () => {
    const found = FLEET_CHARGES.filter((x) => driverAt(FLEET_ASSIGNMENTS,
      x.vehicleId, x.at) !== null);
    expect(found.length).toBeGreaterThan(8);
  });
});

describe("assignments never overlap on one car or one person", () => {
  it("has no two holders of a car at one moment", () => {
    for (const a of FLEET_ASSIGNMENTS) {
      for (const b of FLEET_ASSIGNMENTS) {
        if (a.id >= b.id || a.vehicleId !== b.vehicleId) continue;
        const aEnd = a.to ?? "9999";
        const bEnd = b.to ?? "9999";
        expect(a.from < bEnd && b.from < aEnd, `${a.id} ${b.id}`)
          .toBe(false);
      }
    }
  });

  it("gives each person at most one car now", () => {
    const now = FLEET_ASSIGNMENTS.filter((a) => a.to === null);
    expect(new Set(now.map((a) => a.employeeId)).size).toBe(now.length);
  });
});

describe("the driving licence rule", () => {
  it("covers the last day, not the day after", () => {
    const l = { employeeId: "p", numberMasked: "DL-****00", klass: "x",
      expiresOn: "2026-10-27" };
    expect(licenceState(l, "2026-10-27")).toBe("valid");
    expect(licenceState(l, "2026-10-28")).toBe("ended");
    expect(licenceState(l, "2026-10-27T23:59")).toBe("valid");
    expect(licenceState(null, "2026-10-27")).toBe("none");
  });

  it("refuses an ended or missing licence, a busy car, a car out of service",
    () => {
      const l = licenceOf(DRIVING_LICENCES, "emp-018");
      const free = { status: "in-service" as const, holder: null,
        personCar: null, licence: l, on: "2026-10-27" };
      expect(assignRefusal(free)).toBe("licence-ended");
      expect(assignRefusal({ ...free, licence: null }))
        .toBe("licence-none");
      expect(assignRefusal({ ...free, licence: licenceOf(
        DRIVING_LICENCES, "emp-021") })).toBeNull();
      const held = FLEET_ASSIGNMENTS[0]!;
      expect(assignRefusal({ ...free, licence: licenceOf(DRIVING_LICENCES,
        "emp-021"), holder: held })).toBe("already-held");
      expect(assignRefusal({ ...free, licence: licenceOf(DRIVING_LICENCES,
        "emp-021"), personCar: held })).toBe("person-has-car");
      expect(assignRefusal({ ...free, status: "workshop" }))
        .toBe("not-in-service");
    });

  it("lists only people whose licence is valid today", () => {
    const ok = mayDrive(c, "2026-10-27");
    expect(ok).toContain("emp-021");
    expect(ok).not.toContain("emp-018");
    expect(ok).not.toContain("emp-019");
  });
});

describe("service due", () => {
  it("is the earlier reading of months and km", () => {
    const v = FLEET_VEHICLES.find((x) => x.id === "veh-003")!;
    const s = serviceDue(v);
    expect(s.dueOn).toBe("2026-10-20");
    expect(s.dueKm).toBe(72000);
    expect(s.kmLeft).toBe(160);
  });

  it("clamps to the end of a short month", () => {
    const s = serviceDue({ serviceMonths: 6, serviceKm: 1000,
      lastServiceOn: "2026-08-31", lastServiceKm: 0, odometerKm: 0 });
    expect(s.dueOn).toBe("2027-02-28");
  });
});

describe("vehicle papers in the one expiry feed", () => {
  const feed = expiryFeed(c);
  const cars = feed.filter((r) => r.kind === "vehicle-registration" ||
    r.kind === "vehicle-insurance");

  it("has a registration and an insurance row for every car on the road",
    () => {
      const live = FLEET_VEHICLES.filter((v) => v.status !== "disposed");
      expect(cars).toHaveLength(live.length * 2);
      for (const v of live) {
        const reg = cars.find((r) => r.id === `veh-reg-${v.id.slice(4)}`)!;
        const ins = cars.find((r) => r.id === `veh-ins-${v.id.slice(4)}`)!;
        expect(reg.expiresOn).toBe(v.registrationEndsOn);
        expect(ins.expiresOn).toBe(v.insuranceEndsOn);
      }
    });

  it("keeps a disposed car out of the feed", () => {
    expect(cars.some((r) => r.id.endsWith("008"))).toBe(false);
  });

  it("makes company rows only, masked, so no person's papers change", () => {
    for (const r of cars) {
      expect(r.employeeId).toBeNull();
      expect(r.numberMasked).toMatch(/\*/);
    }
  });

  it("spreads over the buckets and leaves the headline alone", () => {
    expect(new Set(cars.map((r) => r.bucket))).toEqual(new Set(["expired",
      "30", "60", "90", "later"]));
    expect(headline(c).pendingApprovals).toBe(4);
  });

  it("is deterministic", () => {
    expect(expiryFeed(buildDemoCompany())).toEqual(feed);
  });
});
