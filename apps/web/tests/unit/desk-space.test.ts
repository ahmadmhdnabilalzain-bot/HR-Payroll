import { afterEach, describe, expect, it } from "vitest";
import { setTenantConfig } from "../../src/tenant/tenant";
import { resolveItem } from "../../src/item/resolve";
import { csvOfSheets, sheetsFor } from "../../src/lib/exportData";
import { spaceDoc } from "../../src/desk/space/doc";
import {
  enterable, IDEA, mayOpen, picture, proposedOf, shownTeams, whyOf,
} from "../../src/desk/space/model";
import page from "../../src/desk/space/page";
import { AR, EN, sayIn } from "../../src/desk/space/words";
import { ctx, d, log, start, t } from "../helpers/desk";

afterEach(() => setTenantConfig(null));

const pic = (s = start("hr")) => picture(ctx(s));
const dayName = (n: number): string => `D${String(n)}`;

describe("office space", () => {
  it("reads three sites and thirty-eight desks", () => {
    const p = pic();
    expect(p.sites.map((x) => x.desks)).toEqual([4, 30, 4]);
    expect(p.company.desks).toBe(38);
    expect(p.company.headcount).toBe(30);
  });
  it("declared work-from-home Fridays leave Friday nearly empty", () => {
    const ho = pic().sites.find((x) => x.site.startsWith("Head"))!;
    expect(ho.units).toEqual([2200, 2200, 2200, 2200, 450]);
    expect(ho.need).toEqual([22, 22, 22, 22, 5]);
    expect(pic().company.need).toEqual([30, 30, 30, 30, 13]);
  });
  it("a team's source is declared, else set by the company, else assumed",
    () => {
      const by = new Map(pic().teams.map((x) => [x.dept, x.source]));
      expect(by.get("dept-ops")).toBe("declared");
      expect(by.get("dept-exec")).toBe("sample");
      expect(enterable(pic()).map((x) => x.dept).sort())
        .toEqual(["dept-exec", "dept-retail"]);
    });
  it("peak, average and idle share are exact integer arithmetic", () => {
    const co = pic().company;
    expect(co.peak).toBe(30);
    expect(co.peakDay).toBe(0);
    // Mon to Thu 2200+400+400 = 3000, Fri 450+400+400 = 1250 (units
    // in hundredths of a person): 13250 / 5 days = 2650 = 26.5 desks.
    expect(co.avgTenths).toBe(265);
    expect(co.idlePct).toBe(30);
  });
  it("the proposal keeps the peak plus the spare, never more than now", () => {
    expect(proposedOf(22, 30, 10)).toBe(25);
    expect(proposedOf(4, 4, 10)).toBe(4);
    expect(proposedOf(0, 4, 10)).toBe(0);
    expect(pic().company.proposed).toBe(33);
    expect(pic().company.saving).toBe(5);
  });
  it("a team of a company's entry replaces the sample", () => {
    const s = log(start("hr"), { idea: IDEA, kind: "pattern-set",
      ref: "dept-exec", data: { d0: 50, d1: 50, d2: 50, d3: 50, d4: 0 } });
    const x = pic(s).teams.find((q) => q.dept === "dept-exec")!;
    expect(x.source).toBe("entered");
    expect(x.units).toEqual([100, 100, 100, 100, 0]);
  });
  it("desks per zone and the spare share are the company's entry", () => {
    const s = log(log(start("hr"), { idea: IDEA, kind: "zone-set",
      ref: "z-ho-3", data: { desks: 0 } }), { idea: IDEA,
      kind: "buffer-set", ref: "company", data: { pct: 0 } });
    const p = pic(s);
    expect(p.company.desks).toBe(30);
    expect(p.bufferSource).toBe("entered");
    expect(p.sites.find((x) => x.site.startsWith("Head"))!.proposed)
      .toBe(22);
  });
  it("a saving in money exists only once a desk cost is entered", () => {
    expect(pic().deskCost).toBeNull();
    expect(pic().costSaving).toBeNull();
    const s = log(start("hr"), { idea: IDEA, kind: "cost-set",
      ref: "company", data: { fils: 150000 } });
    expect(BigInt(pic(s).costSaving!)).toBe(750000n);
  });
  it("is closed to IT, read-only and everyone but HR and the GM", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    for (const role of ["it", "manager", "employee"] as const) {
      expect(mayOpen(ctx(start(role)).viewer), role).toBe(false);
    }
    expect(mayOpen(ctx({ ...start("hr"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("teams under three people are added together; no person is listed",
    () => {
      const names = shownTeams(pic()).map((x) => x.key);
      expect(names.at(-1)).toBe("small");
      expect(names.filter((k) => k === "small").length).toBe(1);
      const small = shownTeams(pic()).at(-1)!;
      expect(small.headcount).toBe(10);
    });
  it("booking is a step; the verbs carry no name or amount", () => {
    const s = log(start("hr"), { idea: IDEA, kind: "space-book",
      ref: "company", data: { taskId: "task-new-1" } });
    expect(pic(s).booked).toEqual({ taskId: "task-new-1" });
    for (const v of Object.values(page.verbs)) {
      expect(v).not.toMatch(/\d|emp-|AED|approved/i);
    }
  });
  it("every figure has lines that add up", () => {
    const p = pic();
    expect(whyOf("desks", p, "en", dayName).length).toBe(7);
    const peak = whyOf("peak", p, "en", dayName);
    expect(peak.at(-1)!.vars).toEqual({ n: 30, day: "D0" });
    const save = whyOf("saving", p, "en", dayName);
    expect(save.find((l) => l.key === "x.save.total")!.vars)
      .toEqual({ sum: "0 + 5 + 0", n: 5 });
    expect(whyOf("cost", p, "en", dayName)[0]!.key).toBe("x.cost.none");
  });
  it("the item page names no one", () => {
    const ok = resolveItem({ d, s: start("hr"), time: t }, "desk",
      "space.proposal");
    expect(ok.status).toBe("ok");
    for (const role of ["it", "manager"] as const) {
      expect(resolveItem({ d, s: start(role), time: t }, "desk",
        "space.proposal").status).toBe("missing");
    }
  });
  it("the file has team counts, never a person", () => {
    const csv = csvOfSheets(sheetsFor(spaceDoc(pic(), "en"), undefined));
    expect(csv).toContain("Desks needed by weekday");
    expect(csv).not.toMatch(/emp-0|Arjun|Jose/);
  });
});

describe("the words", () => {
  const holes = (text: string): string[] =>
    [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
  it("every English key has an Arabic one with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(holes(AR[k]!), k).toEqual(holes(EN[k]!));
    }
  });
  it("never says approved", () => {
    for (const v of [...Object.values(EN), ...Object.values(AR)]) {
      expect(v).not.toMatch(/approv/i);
    }
  });
  it("fills the placeholders", () => {
    expect(sayIn("en")("tm.note", { n: 3 })).toContain("fewer than 3");
  });
});
