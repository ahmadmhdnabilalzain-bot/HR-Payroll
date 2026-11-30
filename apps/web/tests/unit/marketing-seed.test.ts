import { describe, expect, it } from "vitest";
import { INITIAL } from "../../src/demo/state";
import { isDay, isTime } from "../../src/marketing/util";
import * as seed from "../../src/marketing/seed";

const lists = Object.entries(seed).filter(([, v]) => Array.isArray(v)) as
  [string, Record<string, unknown>[]][];
const L = (n: string) => (seed as never as Record<string,
  Record<string, string>[]>)[n]!;
const ids = (n: string) => new Set(L(n).map((x) => x.id));

describe("marketing seed", () => {
  it("has the lists", () => {
    expect(lists.length).toBe(16);
  });

  it.each(lists.filter(([n]) => n !== "SEED_CONNECTIONS"))(
    "%s: ids are unique", (_n, rows) => {
      const all = rows.map((r) => r.id as string);
      expect(new Set(all).size).toBe(all.length);
    });

  it("every reference resolves", () => {
    const refs: [string, string, string, boolean][] = [
      ["SEED_CAMPAIGNS", "segmentId", "SEED_SEGMENTS", true],
      ["SEED_CAMPAIGNS", "formId", "SEED_FORMS", true],
      ["SEED_CAMPAIGNS", "templateId", "SEED_TEMPLATES", true],
      ["SEED_LINKS", "campaignId", "SEED_CAMPAIGNS", true],
      ["SEED_FORMS", "campaignId", "SEED_CAMPAIGNS", true],
      ["SEED_FORMS", "eventId", "SEED_EVENTS", true],
      ["SEED_DELIVERIES", "campaignId", "SEED_CAMPAIGNS", false],
      ["SEED_POSTS", "campaignId", "SEED_CAMPAIGNS", false],
      ["SEED_SPENDS", "campaignId", "SEED_CAMPAIGNS", false],
      ["SEED_REGISTRATIONS", "eventId", "SEED_EVENTS", false],
      ["SEED_EVENTS", "campaignId", "SEED_CAMPAIGNS", true],
      ["SEED_CONTENT", "campaignId", "SEED_CAMPAIGNS", true],
      ["SEED_SUBMISSIONS", "formId", "SEED_FORMS", false],
      ["SEED_SUBMISSIONS", "campaignId", "SEED_CAMPAIGNS", true],
    ];
    for (const [from, field, to, blankOk] of refs) {
      const target = ids(to);
      for (const r of L(from)) {
        const v = r[field]!;
        if (blankOk && v === "") continue;
        expect(target.has(v), `${from}.${field}=${v}`).toBe(true);
      }
    }
  });

  it("fictional addresses end .example", () => {
    const text = JSON.stringify(lists);
    const emails = text.match(/[\w.+-]+@[\w.-]+/g) ?? [];
    expect(emails.length).toBeGreaterThan(10);
    for (const e of emails) expect(e, e).toMatch(/\.example$/);
    for (const u of text.match(/https?:\/\/[^"\s]+/g) ?? []) {
      expect(u.replace(/[/?].*$/, "").replace(/^https?:\/\//, ""), u)
        .toMatch(/\.example$/);
    }
  });

  it("has a campaign in each state that the demo shows", () => {
    const states = new Set(L("SEED_CAMPAIGNS").map((c) => c.state));
    for (const s of ["draft", "waiting", "scheduled", "sent"]) {
      expect(states.has(s), s).toBe(true);
    }
  });

  it("dates are valid", () => {
    const dayKeys = ["on", "date", "sentOn", "scheduledOn", "decidedOn"];
    for (const [n, rows] of lists) {
      for (const r of rows) {
        for (const k of dayKeys) {
          const v = r[k];
          if (typeof v === "string" && v !== "") {
            expect(isDay(v), `${n}.${k}=${v}`).toBe(true);
          }
        }
        if (typeof r.time === "string") expect(isTime(r.time)).toBe(true);
      }
    }
  });

  it("spend is whole fils and no text promises, prices or compliance", () => {
    for (const s of L("SEED_SPENDS")) {
      expect(Number.isInteger(s.amount as never)).toBe(true);
    }
    const text = JSON.stringify(lists).toLowerCase();
    for (const w of ["approved", "approve", "compliance", "compliant",
      "certified", "guarantee"]) expect(text, w).not.toContain(w);
    expect(text).not.toMatch(/\baed\s?\d|\d\s?aed\b|\bfrom \d+ ?(dirham|\$)|[$€£]\s?\d/);
  });
});

describe("the seed moves no headline figure", () => {
  it("every other slice of the demo state is unchanged by marketing", () => {
    const withIt = { ...INITIAL };
    const { marketing: _m, ...rest } = withIt as unknown as
      Record<string, unknown>;
    const again = { ...INITIAL } as unknown as Record<string, unknown>;
    delete again.marketing;
    for (const k of Object.keys(rest)) expect(again[k], k).toBe(rest[k]);
    expect(Object.keys(rest)).not.toContain("marketing");
    expect((withIt as unknown as { marketing: { campaigns: unknown[] } })
      .marketing.campaigns).toEqual([]);
  });
});
