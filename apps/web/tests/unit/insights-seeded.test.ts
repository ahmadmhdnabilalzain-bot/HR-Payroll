import { describe, expect, it } from "vitest";
import { privacySummary } from "../../src/insights/PrivacyPage";
import { hubOf } from "../../src/insights/calc-hub";
import { siteOf } from "../../src/insights/calc-site";
import { CONNECTION_LABEL, loadSocial, loadWebsite }
  from "../../src/insights/data";
import { connectedOf, INS_INITIAL } from "../../src/insights/model";
import { readingEntries, readingsOf } from "../../src/insights/readings";
import { siteReadings } from "../../src/insights/readings-site";
import { evaluateAll } from "../../src/insights/alerts-calc";
import { RULES_INITIAL, rulesOf } from "../../src/insights/rules";
import { matrixOf, SEATS_INITIAL } from "../../src/insights/seats";
import { SCHED_INITIAL } from "../../src/insights/sched";
import { VIEWS_INITIAL } from "../../src/insights/views";

/** The Insights demo opens filled; nothing in it is after the demo day. */
const DEMO_DAY = "2026-10-27";
const LAST_DATA_DAY = "2026-10-25";
const log = INS_INITIAL.insLog;
const web = loadWebsite(log)!;
const soc = loadSocial(log)!;
/** A date written after the demo day: ISO, or a late month name. */
const LATE = /2026-(1[01]-(2[89]|3\d)|11|12)|\b(Nov|Dec|November|December)\b/;

describe("the seeded default: connected data", () => {
  it("loads demo data for both kinds, labelled as a demo", () => {
    for (const l of [web, soc]) {
      expect(l).not.toBeNull();
      expect(l.origin).toBe("demo");
      expect(l.label).toBe("Demo connection");
      expect(l.label).toBe(CONNECTION_LABEL);
      expect(l.rows.length).toBeGreaterThan(0);
    }
  });
  it("has no row after the demo day, and reaches 25 Oct", () => {
    for (const rows of [web.rows, soc.rows]) {
      const dates = rows.map((r) => r.date).sort();
      expect(dates.every((d) => d <= DEMO_DAY)).toBe(true);
      expect(dates[dates.length - 1]).toBe(LAST_DATA_DAY);
    }
  });
  it("connects the site and exactly four social platforms", () => {
    expect(connectedOf(log, "website")).toEqual(["website"]);
    expect(connectedOf(log, "social")).toEqual(["instagram", "linkedin",
      "facebook", "x"]);
    expect(new Set(soc.rows.map((r) => r.platform))).toEqual(
      new Set(["instagram", "linkedin", "facebook", "x"]));
    expect(INS_INITIAL.insNext).toBe(6);
    expect(log.map((e) => e.seq)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("the seeded default: the privacy page", () => {
  const p = privacySummary({ insLog: log,
    insViews: VIEWS_INITIAL.insViews, insRules: RULES_INITIAL.insRules,
    insSched: SCHED_INITIAL.insSched,
    insSeats: SEATS_INITIAL.insSeats });
  it("counts the connected platforms and says Demo connection", () => {
    expect(p.connections.map((c) => [c.data, c.platforms.length]))
      .toEqual([["website", 1], ["social", 4]]);
    for (const line of p.lines) {
      expect(line.active?.label).toBe("Demo connection");
      expect(line.active?.origin).toBe("demo");
      expect(line.active?.to).toBe(LAST_DATA_DAY);
    }
    expect([p.imports, p.clears, p.reports]).toEqual([0, 0, 0]);
  });
  it("counts the seeded logs", () => {
    expect([p.views, p.rules, p.schedules]).toEqual([6, 3, 2]);
  });
});

describe("the seeded default: the hub readings", () => {
  const hub = hubOf(soc.rows);
  const site = siteOf(web.rows);
  it("read the social hub in English and Arabic", () => {
    for (const lang of ["en", "ar"] as const) {
      const lines = readingsOf(hub, lang);
      expect(lines.length).toBeGreaterThan(0);
      expect(readingEntries(hub, lang).length).toBe(lines.length);
      expect(lines.every((t) => t.trim() !== "")).toBe(true);
      expect(lines.join(" ")).not.toMatch(LATE);
    }
  });
  it("read the website in English and Arabic", () => {
    for (const lang of ["en", "ar"] as const) {
      const lines = siteReadings(site, lang);
      expect(lines.length).toBeGreaterThan(0);
      expect(lines.join(" ")).not.toMatch(LATE);
    }
  });
});

describe("nothing in the seed contradicts the demo day", () => {
  it("dates every seeded event before 2026-10-27", () => {
    const on = [...log, ...SCHED_INITIAL.insSched, ...VIEWS_INITIAL.insViews,
      ...RULES_INITIAL.insRules, ...SEATS_INITIAL.insSeats].map((e) => e.on);
    expect(on.length).toBe(5 + 2 + 6 + 3 + 2);
    expect(on.every((d) => d < DEMO_DAY)).toBe(true);
  });
  it("seeds no import, clear or run that would out-date the data", () => {
    expect(log.every((e) => e.kind === "connect")).toBe(true);
    expect(SCHED_INITIAL.insSched.every((e) => e.kind === "set-cadence"))
      .toBe(true);
  });
});

describe("the seeded default: no screen is empty", () => {
  it("opens the seat change log with set-up lines, no new access", () => {
    expect(SEATS_INITIAL.insSeats.map((e) => e.seq)).toEqual([1, 2]);
    expect(SEATS_INITIAL.insSeatsNext).toBe(3);
    const m = matrixOf(SEATS_INITIAL.insSeats);
    expect(Object.values(m.manager).some(Boolean)).toBe(false);
    expect(Object.values(m.hr).every(Boolean)).toBe(true);
  });
  it("has one earlier crossing and none in the last week", () => {
    const rs = rulesOf(RULES_INITIAL.insRules);
    const ev = evaluateAll(rs, web.rows, soc.rows);
    expect(ev.fired.map((f) => [f.ruleSeq, f.weekStart]))
      .toEqual([[3, "2026-09-28"]]);
  });
});
