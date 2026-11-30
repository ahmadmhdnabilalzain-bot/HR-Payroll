import { describe, expect, it } from "vitest";
import { capacityLoad, finiteSchedule }
  from "../../src/manufacturing/math/capacity";

const AS = "2026-12-01"; // a Tuesday
const C = [{ id: "cnc", minutesPerDay: 480 }, { id: "wld",
  minutesPerDay: 240 }];

describe("capacityLoad", () => {
  it("fills a day and shows the percentage in basis points", () => {
    const r = capacityLoad({ asOf: AS, days: 3, centres: C, jobs: [
      { orderId: "MO-1", wcId: "cnc", minutes: 240, start: AS }] });
    expect(r.centres[0]!.days[0]).toMatchObject({ load: 240,
      capacity: 480, pct: 5000 });
    expect(r.overload["cnc"]).toBe(0);
  });
  it("spills a long job over the next days", () => {
    const r = capacityLoad({ asOf: AS, days: 4, centres: C, jobs: [
      { orderId: "MO-1", wcId: "cnc", minutes: 1000, start: AS }] });
    expect(r.centres[0]!.days.map((d) => d.load))
      .toEqual([480, 480, 40, 0]);
  });
  it("queues a later job behind an earlier one", () => {
    const r = capacityLoad({ asOf: AS, days: 3, centres: C, jobs: [
      { orderId: "B", wcId: "wld", minutes: 100, start: AS },
      { orderId: "A", wcId: "wld", minutes: 200, start: AS }] });
    expect(r.centres[1]!.days.map((d) => d.load)).toEqual([240, 60, 0]);
  });
  it("reports minutes beyond the horizon as overload", () => {
    const r = capacityLoad({ asOf: AS, days: 2, centres: C, jobs: [
      { orderId: "A", wcId: "wld", minutes: 600, start: AS }] });
    expect(r.overload["wld"]).toBe(120);
  });
  it("starts a job on its own start day", () => {
    const r = capacityLoad({ asOf: AS, days: 3, centres: C, jobs: [
      { orderId: "A", wcId: "cnc", minutes: 60, start: "2026-12-03" }] });
    expect(r.centres[0]!.days.map((d) => d.load)).toEqual([0, 0, 60]);
  });
  it("skips non-working days", () => {
    const r = capacityLoad({ asOf: "2026-12-04", days: 4, centres: C,
      workDays: (iso) => iso !== "2026-12-05" && iso !== "2026-12-06",
      jobs: [{ orderId: "A", wcId: "wld", minutes: 300,
        start: "2026-12-04" }] });
    expect(r.centres[1]!.days.map((d) => [d.load, d.pct])).toEqual([
      [240, 10000], [0, 0], [0, 0], [60, 2500]]);
  });
  it("rejects fractional minutes", () => {
    expect(() => capacityLoad({ asOf: AS, days: 2, centres: C, jobs: [
      { orderId: "A", wcId: "cnc", minutes: 1.5, start: AS }] })).toThrow();
  });
});

describe("finiteSchedule", () => {
  it("runs steps in sequence and keeps same-day room", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "MO-1", seq: 20, wcId: "wld", minutes: 40, due: "2026-12-09" },
      { orderId: "MO-1", seq: 10, wcId: "cnc", minutes: 200,
        due: "2026-12-09" }] });
    expect(r.map((p) => [p.seq, p.startDay, p.endDay])).toEqual([
      [10, AS, AS], [20, AS, AS]]);
  });
  it("moves the next step to the day after when none is left", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "wld", minutes: 240, due: "2026-12-09" },
      { orderId: "A", seq: 2, wcId: "wld", minutes: 60, due: "2026-12-09" }
    ] });
    expect(r[1]).toMatchObject({ startDay: "2026-12-02",
      endDay: "2026-12-02" });
  });
  it("schedules the earliest due order first", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "LATER", seq: 1, wcId: "wld", minutes: 240,
        due: "2026-12-20" },
      { orderId: "SOON", seq: 1, wcId: "wld", minutes: 240,
        due: "2026-12-03" }] });
    expect(r[0]!.orderId).toBe("SOON");
    expect(r[0]!.startDay).toBe(AS);
    expect(r[1]).toMatchObject({ orderId: "LATER",
      startDay: "2026-12-02" });
  });
  it("spills a big step over days and flags lateness", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "cnc", minutes: 1000,
        due: "2026-12-02" }] });
    expect(r[0]).toMatchObject({ startDay: AS, endDay: "2026-12-03",
      late: true });
  });
  it("is not late when it ends by the due day", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "cnc", minutes: 100,
        due: AS }] });
    expect(r[0]!.late).toBe(false);
  });
  it("shares a centre between orders without exceeding the day", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "cnc", minutes: 300, due: "2026-12-05" },
      { orderId: "B", seq: 1, wcId: "cnc", minutes: 300,
        due: "2026-12-06" }] });
    expect(r[1]).toMatchObject({ startDay: AS, endDay: "2026-12-02" });
  });
  it("honours a working-day rule", () => {
    const r = finiteSchedule({ asOf: "2026-12-04", centres: C,
      workDays: (d) => d !== "2026-12-05" && d !== "2026-12-06",
      jobs: [{ orderId: "A", seq: 1, wcId: "cnc", minutes: 600,
        due: "2026-12-31" }] });
    expect(r[0]).toMatchObject({ startDay: "2026-12-04",
      endDay: "2026-12-07" });
  });
  it("throws for an unknown centre and for no capacity", () => {
    expect(() => finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "zz", minutes: 1, due: AS }] }))
      .toThrow();
    expect(() => finiteSchedule({ asOf: AS, limitDays: 10,
      centres: [{ id: "x", minutesPerDay: 0 }], jobs: [
        { orderId: "A", seq: 1, wcId: "x", minutes: 5, due: AS }] }))
      .toThrow();
  });
  it("places a zero-minute step on the ready day", () => {
    const r = finiteSchedule({ asOf: AS, centres: C, jobs: [
      { orderId: "A", seq: 1, wcId: "cnc", minutes: 0, due: AS }] });
    expect(r[0]).toMatchObject({ startDay: AS, endDay: AS });
  });
});
