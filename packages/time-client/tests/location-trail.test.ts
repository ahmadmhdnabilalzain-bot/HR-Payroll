import { describe, expect, it } from "vitest";
import {
  agreedAt,
  buildDayTrail,
  classifyPoint,
  consentActive,
  dayCutoff,
  DEMO_PLACES,
  DEMO_SITES,
  DemoLocationSource,
  haversineMeters,
  insideShift,
  MAX_SAMPLES_PER_SHIFT,
  purgeBefore,
  retentionOk,
  sampleSchedule,
  samplingAllowed,
  trailCounts,
  withinConsent,
  type ConsentEvent,
  type TrailSite,
} from "../src/location-trail";

const SITE: TrailSite = { id: "s1", name: "Site one", lat: 25.197,
  lng: 55.274, radiusM: 250 };
const DAY = { date: "2026-12-01", startMin: 8 * 60, endMin: 17 * 60 };

describe("classifyPoint: inside and outside the geofence", () => {
  it("the centre is inside, at distance 0", () => {
    expect(classifyPoint(25.197, 55.274, [SITE])).toEqual({ inside: true,
      siteId: "s1", distanceM: 0 });
  });
  it("the edge itself counts as inside; a hair beyond is outside", () => {
    const p = { lat: 25.199, lng: 55.274 };
    const d = haversineMeters(p, SITE);
    expect(classifyPoint(p.lat, p.lng, [{ ...SITE, radiusM: d }]).inside)
      .toBe(true);
    expect(classifyPoint(p.lat, p.lng, [{ ...SITE,
      radiusM: d - 0.01 }]).inside).toBe(false);
  });
  it("picks the nearest site; no site means outside and null", () => {
    const c = classifyPoint(24.454, 54.377, DEMO_SITES);
    expect(c.siteId).toBe("site-ad");
    expect(c.inside).toBe(true);
    expect(classifyPoint(25.4, 55.5, [])).toEqual({ inside: false,
      siteId: null, distanceM: null });
    const far = classifyPoint(25.789, 55.943, DEMO_SITES);
    expect(far.inside).toBe(false);
    expect(far.distanceM).toBeGreaterThan(1000);
  });
});

describe("sampleSchedule: inside the shift window only", () => {
  it("starts at the shift start, never after its end", () => {
    const s = sampleSchedule(DAY, 60);
    expect(s[0]).toBe("2026-12-01T08:00");
    expect(s.at(-1)).toBe("2026-12-01T17:00");
    expect(s).toHaveLength(10);
    for (const at of s) {
      const m = Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16));
      expect(insideShift(DAY, m)).toBe(true);
    }
  });
  it("raises an interval under 10 minutes to 10", () => {
    const s = sampleSchedule({ ...DAY, endMin: 8 * 60 + 30 }, 1);
    expect(s).toEqual(["2026-12-01T08:00", "2026-12-01T08:10",
      "2026-12-01T08:20", "2026-12-01T08:30"]);
  });
  it("caps the points per shift", () => {
    expect(sampleSchedule(DAY, 10)).toHaveLength(MAX_SAMPLES_PER_SHIFT);
    expect(sampleSchedule(DAY, 10, 3)).toHaveLength(3);
    expect(sampleSchedule(DAY, 10, 500)).toHaveLength(MAX_SAMPLES_PER_SHIFT);
  });
  it("a window that ends before it starts has no point", () => {
    expect(sampleSchedule({ ...DAY, endMin: 7 * 60 })).toEqual([]);
    expect(insideShift(DAY, 7 * 60 + 59)).toBe(false);
    expect(insideShift(DAY, 17 * 60 + 1)).toBe(false);
  });
});

describe("the consent gate: no sample outside consent", () => {
  const agreed: ConsentEvent[] = [{ decision: "agree",
    at: "2026-12-01T07:01" }];
  const withdrawn: ConsentEvent[] = [...agreed, { decision: "withdraw",
    at: "2026-12-01T12:00" }];
  it("needs the company switch AND a current agreement", () => {
    expect(samplingAllowed(false, agreed)).toBe(false);
    expect(samplingAllowed(true, [])).toBe(false);
    expect(samplingAllowed(true, withdrawn)).toBe(false);
    expect(samplingAllowed(true, agreed)).toBe(true);
    expect(consentActive(withdrawn)).toBe(false);
  });
  it("drops points before agreeing and after withdrawing", () => {
    const src = new DemoLocationSource("emp-017");
    const pts = src.batch(["2026-12-01T06:00", "2026-12-01T09:00",
      "2026-12-01T13:00"]);
    expect(withinConsent(pts, withdrawn).map((p) => p.at))
      .toEqual(["2026-12-01T09:00"]);
    expect(withinConsent(pts, [])).toEqual([]);
    expect(agreedAt(withdrawn, "2026-12-01T12:00")).toBe(false);
  });
});

describe("the Demo location source", () => {
  it("six fictional places, coordinates at 3 decimals, in the UAE", () => {
    expect(DEMO_PLACES).toHaveLength(6);
    for (const p of DEMO_PLACES) {
      expect(Math.round(p.lat * 1000) / 1000).toBe(p.lat);
      expect(Math.round(p.lng * 1000) / 1000).toBe(p.lng);
      expect(p.lat).toBeGreaterThan(22.5);
      expect(p.lat).toBeLessThan(26.5);
      expect(p.lng).toBeGreaterThan(51);
      expect(p.lng).toBeLessThan(56.5);
    }
  });
  it("is deterministic and stays at 3 decimals", () => {
    const times = sampleSchedule(DAY, 60);
    const a = new DemoLocationSource("emp-017").batch(times);
    expect(new DemoLocationSource("emp-017").batch(times)).toEqual(a);
    for (const p of a) {
      expect(Math.round(p.lat * 1000) / 1000).toBe(p.lat);
    }
    expect(new Set(a.map((p) => p.placeName)).size).toBe(6);
  });
});

describe("retention", () => {
  it("dayCutoff counts today as the first day kept", () => {
    expect(dayCutoff("2026-12-01", 1)).toBe("2026-12-01");
    expect(dayCutoff("2026-12-01T10:30", 30)).toBe("2026-11-02");
    expect(dayCutoff("2026-03-01", 2)).toBe("2026-02-28");
  });
  it("purgeBefore keeps the cutoff day and counts what went", () => {
    const s = [{ at: "2026-11-01T09:00" }, { at: "2026-11-02T00:00" },
      { at: "2026-12-01T08:00" }];
    const r = purgeBefore(s, "2026-11-02");
    expect(r.keptCount).toBe(2);
    expect(r.removedCount).toBe(1);
    expect(r.kept.map((x) => x.at)).toEqual(["2026-11-02T00:00",
      "2026-12-01T08:00"]);
  });
  it("accepts 1 to 90 whole days", () => {
    expect(retentionOk(1)).toBe(true);
    expect(retentionOk(90)).toBe(true);
    expect(retentionOk(0)).toBe(false);
    expect(retentionOk(91)).toBe(false);
    expect(retentionOk(2.5)).toBe(false);
  });
});

describe("the day trail", () => {
  it("lists one day, oldest first, with inside or outside", () => {
    const src = new DemoLocationSource("x");
    const pts = [...src.batch(sampleSchedule(DAY, 60)),
      ...src.batch(["2026-11-30T09:00"])].reverse();
    const rows = buildDayTrail(pts, "2026-12-01", DEMO_SITES);
    expect(rows).toHaveLength(10);
    expect(rows[0]!.at).toBe("2026-12-01T08:00");
    const c = trailCounts(rows);
    expect(c.inside + c.outside).toBe(c.total);
    expect(c.inside).toBeGreaterThan(0);
    expect(c.outside).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.siteName === null).toBe(!r.inside);
    }
  });
});
