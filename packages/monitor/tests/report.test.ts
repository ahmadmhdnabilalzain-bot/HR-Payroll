import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  carriesData,
  fingerprintOf,
  reportProblems,
  scrubReport,
  type RawReport,
} from "../src/report";
import {
  AMOUNTS,
  EIDS,
  EMAILS,
  IBANS,
  NAMES_ARABIC,
  NAMES_PLAIN,
  NAMES_QUOTED,
  PHONES,
  compact,
} from "./samples";

const VALUES = [...AMOUNTS, ...IBANS, ...EIDS, ...PHONES, ...EMAILS,
  ...NAMES_PLAIN, ...NAMES_ARABIC];
const QUOTED = NAMES_QUOTED.map((n) => `'${n}'`);

const raw = (message: string, route = "/people/emp-001"): RawReport => ({
  kind: "TypeError", message, route, release: "a1b2c3d",
  tenant: "zarqan-demo", userId: "user-7", seat: "hr",
  at: "2026-11-30T08:00:00.000Z" });

/** A value, or something recoverable from it, is still in `out`. */
const survives = (out: string, v: string) =>
  out.includes(v) || (compact(v).length >= 4 &&
    compact(out).includes(compact(v)));

const frame = fc.constantFrom(
  (v: string) => `Cannot load ${v}`,
  (v: string) => `Failed to pay ${v} today`,
  (v: string) => `${v} not found in row`,
  (v: string) => `bad value (${v}) at step`,
  (v: string) => `Invalid input: ${v}.`);

describe("scrubReport: no personal data or pay survives", () => {
  it("in messages (property)", () => {
    fc.assert(fc.property(fc.constantFrom(...VALUES, ...QUOTED), frame,
      (v, f) => {
        const r = scrubReport(raw(f(v)));
        expect(r).not.toBeNull();
        expect(survives(r!.message, v.replace(/'/g, "")), r!.message)
          .toBe(false);
        expect(reportProblems(r!)).toEqual([]);
      }), { numRuns: 300 });
  });

  it("in addresses: the route is a pattern (property)", () => {
    fc.assert(fc.property(fc.constantFrom(...EMAILS, ...PHONES, ...EIDS,
      ...IBANS, "fatima-al-mansoori", "12500.00"), (v) => {
      const r = scrubReport(raw("Cannot load page",
        `https://app.example/people/${encodeURIComponent(v)}?q=${v}`));
      expect(r).not.toBeNull();
      expect(r!.route).toBe("/people/:id");
      expect(JSON.stringify(r)).not.toContain(v);
    }), { numRuns: 100 });
  });

  it("the user id never leaves; its 16 hex hash does", () => {
    const r = scrubReport(raw("Cannot load page"))!;
    expect(r.userHash).toMatch(/^[0-9a-f]{16}$/);
    expect(JSON.stringify(r)).not.toContain("user-7");
  });

  it("a scrubber that fails drops the event", () => {
    const why: string[] = [];
    const boom = () => { throw new RangeError("x"); };
    expect(scrubReport(raw("Cannot load"), [boom], (w) => why.push(w)))
      .toBeNull();
    expect(why).toEqual(["RangeError"]);
  });

  it("a report that would still carry a value is dropped", () => {
    const why: string[] = [];
    const bad = { ...raw("Cannot load"), tenant: "0501234567" };
    expect(scrubReport(bad, [], (w) => why.push(w))).toBeNull();
    expect(why[0]).toMatch(/^unclean:tenant/);
  });

  it("scrubbing is a fixed point on what it produced (property)", () => {
    fc.assert(fc.property(fc.string({ maxLength: 120 }), (s) => {
      const r = scrubReport(raw(s === "" ? "x" : s));
      if (r !== null) expect(carriesData(r.message)).toBe(false);
    }), { numRuns: 500 });
  });
});

describe("reportProblems: the server's check", () => {
  const clean = scrubReport(raw("Cannot read properties of undefined"))!;

  it("a clean report passes", () => {
    expect(reportProblems(clean)).toEqual([]);
  });

  it("refuses raw values in the message (property)", () => {
    fc.assert(fc.property(fc.constantFrom(...VALUES, ...QUOTED), frame,
      (v, f) => {
        expect(reportProblems({ ...clean, message: f(v) }))
          .toContain("message");
      }), { numRuns: 300 });
  });

  it("refuses an address with values, a bad hash and a bad count", () => {
    expect(reportProblems({ ...clean, route: "/people/emp-001" }))
      .toEqual(["route"]);
    expect(reportProblems({ ...clean, userHash: "user-7" }))
      .toEqual(["userHash"]);
    expect(reportProblems({ ...clean, count: 0 })).toEqual(["count"]);
    expect(reportProblems({ ...clean, release: "fatima@x.example" }))
      .toEqual(["release"]);
  });

  it("the fingerprint is stable and 16 hex digits", () => {
    expect(fingerprintOf("E", "m", "/r")).toBe(fingerprintOf("E", "m",
      "/r"));
    expect(fingerprintOf("E", "m", "/r")).toMatch(/^[0-9a-f]{16}$/);
    expect(fingerprintOf("E", "m", "/r")).not.toBe(fingerprintOf("E", "m",
      "/s"));
  });
});
