import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ADAPTERS,
  adapterById,
  dedupe,
  demoCsv,
  demoPunches,
  DEMO_STRAY_BADGE,
  detectAdapter,
  HALCYON,
  localToUtc,
  matchPunch,
  NORTHGATE,
  ORBIT_CARD,
  parsePunches,
  punchKey,
  staffBadge,
  STANDARD_CSV,
  type NormalPunch,
} from "../src/devices/index";

const P = (over: Partial<NormalPunch> = {}): NormalPunch => ({
  deviceCode: "NG-HQ-01", badge: "0017", at: "2026-10-27T07:45:12",
  direction: "in", ...over });

describe("the four adapters normalise their own lines", () => {
  it("Northgate FacePoint", () => {
    expect(NORTHGATE.parseLine("NGF;ng-hq-01;0017;20261027;074512;I"))
      .toEqual(P());
    expect(NORTHGATE.parseLine("NGF;NG-HQ-01;0017;20261027;163005;O"))
      .toEqual(P({ at: "2026-10-27T16:30:05", direction: "out" }));
    expect(NORTHGATE.parseLine("NGF;NG-HQ-01;0017;20261027;074512;"))
      .toEqual(P({ direction: null }));
  });
  it("Halcyon Print, header skipped", () => {
    expect(HALCYON.parseLine("terminal,user_id,date,time,event"))
      .toBeNull();
    expect(HALCYON.parseLine("HP-AA-02,17,27/10/2026,07:58,CHECK-IN"))
      .toEqual(P({ deviceCode: "HP-AA-02", badge: "17",
        at: "2026-10-27T07:58:00" }));
  });
  it("Orbit Card Reader, 0 in and 1 out", () => {
    expect(ORBIT_CARD.parseLine(
      "2026-10-27 17:02:44 RDR=OR-WH-03 CARD=000017 DIR=1"))
      .toEqual(P({ deviceCode: "OR-WH-03", badge: "000017",
        at: "2026-10-27T17:02:44", direction: "out" }));
  });
  it("Standard CSV, seconds optional", () => {
    expect(STANDARD_CSV.parseLine("KS-LB-01,0017,2026-10-27T07:55,in"))
      .toEqual(P({ deviceCode: "KS-LB-01", at: "2026-10-27T07:55:00" }));
  });
  it("every sample line parses with its own adapter", () => {
    for (const a of ADAPTERS) {
      const r = parsePunches(a.sample.join("\n"), a);
      expect(r.errors, a.id).toEqual([]);
      expect(r.punches.length, a.id).toBeGreaterThan(0);
      expect(adapterById(a.id)).toBe(a);
    }
  });
  it("names are fictional and claim nothing", () => {
    const text = ADAPTERS.map((a) => a.name).join(" ").toLowerCase();
    expect(text).not.toMatch(/certified|compatible|official|zkteco|suprema/);
  });
});

describe("line-level errors", () => {
  it("names the line and the field that is wrong", () => {
    const text = ["NGF;NG-HQ-01;0017;20261027;074512;I",
      "NGF;NG-HQ-01;0017;20260230;074512;I",
      "NGF;NG-HQ-01;0017;20261027;254512;I",
      "NGF;NG HQ;0017;20261027;074512;I",
      "NGF;NG-HQ-01;;20261027;074512;I",
      "NGF;NG-HQ-01;0017;20261027;074512;X",
      "NGF;NG-HQ-01;0017",
      "hello", "", "# a comment"].join("\n");
    const r = parsePunches(text, NORTHGATE);
    expect(r.punches.map((x) => x.line)).toEqual([1]);
    expect(r.errors.map((e) => [e.line, e.problem])).toEqual([
      [2, "date"], [3, "time"], [4, "device"], [5, "badge"],
      [6, "direction"], [7, "fields"], [8, "format"]]);
  });
  it("Windows line ends and a leap day", () => {
    const r = parsePunches("KS-1,7,2028-02-29T08:00,in\r\n" +
      "KS-1,7,2026-02-29T08:00,in", STANDARD_CSV);
    expect(r.punches.length).toBe(1);
    expect(r.errors[0]).toMatchObject({ line: 2, problem: "date" });
  });
});

describe("format detection", () => {
  it("finds each family from its first line", () => {
    for (const a of ADAPTERS) {
      expect(detectAdapter(`\n# x\n${a.sample.join("\n")}`)?.id, a.id)
        .toBe(a.id);
    }
    expect(detectAdapter("nothing here")).toBeNull();
    expect(detectAdapter("")).toBeNull();
  });
});

describe("duplicates: device, badge and time", () => {
  it("leading zeros on a badge are the same badge", () => {
    expect(punchKey(P({ badge: "0017" }))).toBe(punchKey(P({ badge: "17" })));
    expect(punchKey(P())).not.toBe(punchKey(P({ deviceCode: "X-1" })));
  });
  it("against what is kept and within the same text", () => {
    const parsed = [P(), P({ badge: "17" }), P({ direction: "out",
      at: "2026-10-27T16:30:00" })].map((punch, i) => ({ line: i + 1,
      punch }));
    const once = dedupe(parsed, new Set());
    expect(once.fresh.map((x) => x.line)).toEqual([1, 3]);
    expect(once.duplicates.map((x) => x.line)).toEqual([2]);
    const again = dedupe(parsed, new Set(once.fresh.map((x) =>
      punchKey(x.punch))));
    expect(again.fresh).toEqual([]);
    expect(again.duplicates.length).toBe(3);
  });
});

describe("the badge matcher", () => {
  const devices = [{ code: "NG-HQ-01", status: "active" as const },
    { code: "OLD-1", status: "disabled" as const }];
  const holders = [{ employeeId: "a", badges: ["0017"] },
    { employeeId: "b", badges: ["0042", "77"] },
    { employeeId: "c", badges: ["077"] }];
  it("automatic only when one person holds the badge", () => {
    expect(matchPunch(P({ badge: "17" }), devices, holders))
      .toEqual({ kind: "auto", employeeId: "a" });
    expect(matchPunch(P({ badge: "77" }), devices, holders)).toEqual({
      kind: "pick", reason: "several-holders", candidates: ["b", "c"] });
    expect(matchPunch(P({ badge: "5" }), devices, holders)).toEqual({
      kind: "pick", reason: "no-holder", candidates: [] });
  });
  it("an unknown or disabled device is never automatic", () => {
    expect(matchPunch(P({ deviceCode: "ZZ-9" }), devices, holders))
      .toMatchObject({ kind: "pick", reason: "unknown-device",
        candidates: ["a"] });
    expect(matchPunch(P({ deviceCode: "OLD-1" }), devices, holders))
      .toMatchObject({ kind: "pick", reason: "disabled-device" });
  });
  it("a staff number gives its digits as a badge", () => {
    expect(staffBadge("ZDB-0017")).toBe("0017");
    expect(staffBadge("none")).toBeNull();
  });
});

describe("the Demo device", () => {
  it("is deterministic from the date", () => {
    const a = demoPunches("2026-10-27", "DEMO-1", ["0001", "0002"]);
    expect(a).toEqual(demoPunches("2026-10-27", "DEMO-1", ["0001",
      "0002"]));
    expect(a.length).toBe(5);
    expect(a[0]).toEqual({ deviceCode: "DEMO-1", badge: "0001",
      at: "2026-10-27T07:40:00", direction: "in" });
    expect(a[3]).toMatchObject({ at: "2026-10-27T16:41:00" });
    expect(a[4]?.badge).toBe(DEMO_STRAY_BADGE);
    expect(() => demoPunches("27/10/2026", "D", [])).toThrow(/asOf/);
  });
  it("its CSV reads back through Standard CSV unchanged", () => {
    const a = demoPunches("2026-10-27", "DEMO-1", ["0001"]);
    const r = parsePunches(demoCsv(a), STANDARD_CSV);
    expect(r.errors).toEqual([]);
    expect(r.punches.map((x) => x.punch)).toEqual(a);
  });
});

describe("time and purity", () => {
  it("Dubai local time to UTC", () => {
    expect(localToUtc("2026-10-27T07:45:12"))
      .toBe("2026-10-27T03:45:12.000Z");
    expect(localToUtc("2026-10-27T02:00:00"))
      .toBe("2026-10-26T22:00:00.000Z");
    expect(() => localToUtc("2026-10-27 02:00")).toThrow();
  });
  it("no clock, browser global, timer, network or storage", () => {
    const dir = join(import.meta.dirname, "..", "src", "devices");
    const banned = [/Date\.now/, /new Date\(\)/, /\bwindow\b/,
      /\bdocument\b/, /setTimeout/, /fetch\(/, /localStorage/,
      /Math\.random/, /from\s+["']node:/];
    for (const f of readdirSync(dir)) {
      const t = readFileSync(join(dir, f), "utf8");
      for (const re of banned) expect(re.test(t), `${f} ${re}`).toBe(false);
    }
  });
});
