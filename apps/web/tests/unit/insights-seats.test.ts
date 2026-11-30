import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { PERSON_COLUMNS } from "../../src/insights/csv";
import { INS_INITIAL } from "../../src/insights/model";
import type { InsEvent } from "../../src/insights/model";
import { privacySummary } from "../../src/insights/PrivacyPage";
import { CAPS, SEATS, SEATS_INITIAL, can, explainSeat, matrixOf,
  reduceSeats, seatWhyNot, type SeatsAction, type SeatsDraft,
  type SeatsEvent } from "../../src/insights/seats";
import { seatsAudit } from "../../src/insights/seats-audit";
import { WORDS, say, type WordKey } from "../../src/insights/words";
import { WORDS_SEATS } from "../../src/insights/words-seats";
import { AREAS_SEATS } from "../../src/insights/areas-seats";
import type { Role } from "../../src/demo/state";

type St = typeof SEATS_INITIAL & { role: Role; readOnly: boolean };
const st = (role: Role = "gm", readOnly = false): St =>
  ({ ...SEATS_INITIAL, insSeats: [], insSeatsNext: 1, role, readOnly });
const act = (s: St, e: SeatsDraft): St => reduceSeats(s,
  { type: "insights-seats", event: { ...e, by: "e1", on: "2026-11-30" } });
const run = (...e: SeatsDraft[]): St => e.reduce(act, st());
const set = (seat: "hr" | "manager", cap: (typeof CAPS)[number],
  allowed: boolean): SeatsDraft => ({ kind: "set", seat, cap, allowed });
const ROLES: Role[] = ["gm", "hr", "manager", "it", "employee"];
const caps = (s: St, role: Role, ro = false) => CAPS.filter((c) =>
  can({ role, readOnly: ro, insSeats: s.insSeats }, c));

describe("the default matrix", () => {
  it("gives the GM all, HR all, the Manager none, IT and employees none",
    () => {
      expect(caps(st(), "gm")).toEqual([...CAPS]);
      expect(caps(st(), "hr")).toEqual([...CAPS]);
      expect(caps(st(), "manager")).toEqual([]);
      expect(caps(st(), "it")).toEqual([]);
      expect(caps(st(), "employee")).toEqual([]);
    });
  it("lets a read-only seat read but never import or report", () => {
    for (const r of ["gm", "hr"] as const) {
      expect(caps(st(), r, true)).toEqual(["website", "social", "spend",
        "alerts"]);
    }
  });
  it("works when the log is missing (older callers)", () => {
    expect(can({ role: "hr", readOnly: false }, "import")).toBe(true);
    expect(can({ role: "manager", readOnly: false }, "website"))
      .toBe(false);
    expect(can({ role: "hr", readOnly: true }, "report")).toBe(false);
  });
});

describe("changing the matrix", () => {
  it("grants and revokes, and `can` follows", () => {
    const s = run(set("manager", "website", true),
      set("manager", "report", true), set("hr", "spend", false));
    expect(caps(s, "manager")).toEqual(["website", "report"]);
    expect(can(s, "spend")).toBe(true);
    expect(caps(s, "hr")).toEqual(["website", "social", "import",
      "report", "alerts"]);
    expect(caps({ ...s, role: "hr" }, "hr")).not.toContain("spend");
  });
  it("replays in order: the last step wins", () => {
    const s = run(set("hr", "social", false), set("hr", "social", true),
      set("hr", "alerts", false));
    expect(matrixOf(s.insSeats).hr.social).toBe(true);
    expect(matrixOf(s.insSeats).hr.alerts).toBe(false);
    expect(s.insSeats.map((e) => e.seq)).toEqual([1, 2, 3]);
    expect(s.insSeatsNext).toBe(4);
  });
  it("resets one seat to its defaults", () => {
    const s = run(set("hr", "social", false), set("manager", "website",
      true), { kind: "reset", seat: "hr" });
    expect(caps(s, "hr")).toEqual([...CAPS]);
    expect(caps(s, "manager")).toEqual(["website"]);
  });
  it("removes the dependent capabilities with the last dashboard", () => {
    const s = run(set("hr", "website", false), set("hr", "social", false));
    expect(caps(s, "hr")).toEqual([]);
    expect(seatWhyNot(s, set("hr", "import", true)))
      .toBe("INS_SEAT_NEEDS_DATA");
  });
  it("never changes the GM, IT or employees", () => {
    const s = run(set("hr", "social", false));
    for (const r of ["gm"] as const) expect(caps(s, r)).toEqual([...CAPS]);
    for (const r of ["it", "employee"] as const) {
      expect(caps(s, r)).toEqual([]);
    }
    expect(seatWhyNot(st(), { kind: "set", seat: "gm" as never,
      cap: "spend", allowed: false })).toBe("INS_SEAT_BAD_SEAT");
    expect(seatWhyNot(st(), { kind: "reset", seat: "it" as never }))
      .toBe("INS_SEAT_BAD_SEAT");
  });
});

describe("the guards", () => {
  it("lets only the GM, and not read-only, change it", () => {
    for (const [r, ro] of [["hr", false], ["manager", false],
      ["it", false], ["employee", false], ["gm", true]] as const) {
      const s = st(r, ro);
      expect(seatWhyNot(s, set("manager", "website", true)))
        .toBe("INS_SEAT_NOT_GM");
      expect(act(s, set("manager", "website", true))).toBe(s);
    }
  });
  it("grants spend only with website or social", () => {
    expect(seatWhyNot(st(), set("manager", "spend", true)))
      .toBe("INS_SEAT_SPEND_NEEDS_DATA");
    const s = run(set("manager", "social", true));
    expect(seatWhyNot(s, set("manager", "spend", true))).toBeNull();
  });
  it("grants import, report and alerts only with a dashboard", () => {
    for (const c of ["import", "report", "alerts"] as const) {
      expect(seatWhyNot(st(), set("manager", c, true)))
        .toBe("INS_SEAT_NEEDS_DATA");
    }
  });
  it("refuses a change that equals the current value", () => {
    expect(seatWhyNot(st(), set("hr", "social", true)))
      .toBe("INS_SEAT_NO_CHANGE");
    expect(seatWhyNot(st(), { kind: "reset", seat: "hr" }))
      .toBe("INS_SEAT_NO_CHANGE");
    const s = st();
    expect(act(s, set("manager", "website", false))).toBe(s);
  });
  it("only ever adds to the log (property)", () => {
    const draft = fc.record({ kind: fc.constant("set" as const),
      seat: fc.constantFrom(...SEATS), cap: fc.constantFrom(...CAPS),
      allowed: fc.boolean() });
    fc.assert(fc.property(fc.array(draft, { maxLength: 25 }), (list) => {
      let s = st();
      for (const e of list) {
        const next = act(s, e);
        expect(next.insSeats.length).toBe(s.insSeats.length +
          (seatWhyNot(s, e) === null ? 1 : 0));
        s = next;
      }
      const m = matrixOf(s.insSeats);
      for (const seat of SEATS) {
        const w = m[seat];
        if (!w.website && !w.social) {
          expect([w.spend, w.import, w.report, w.alerts])
            .toEqual([false, false, false, false]);
        }
      }
    }));
  });
});

describe("the audit line", () => {
  const make = ((action: string, area: string, subject: unknown,
    summary: string) => ({ action, area, subject, summary })) as never;
  const ctx = (s: St) => ({ s, d: {}, make, who: "Dana" }) as never;
  const a = (e: SeatsDraft): SeatsAction => ({ type: "insights-seats",
    event: { ...e, by: "e1", on: "2026-11-30" } });
  it("says who changed what, and nothing for a refused step", () => {
    const x = seatsAudit(a(set("manager", "website", true)), ctx(st()));
    expect(x?.summary).toBe("Dana allowed website insights for the " +
      "Manager seat.");
    expect(seatsAudit(a({ kind: "reset", seat: "manager" }), ctx(st())))
      .toBeNull();
    expect(seatsAudit(a(set("hr", "spend", false)), ctx(st())))
      .toMatchObject({ action: "setup.insights-seat-set" });
    expect(seatsAudit(a(set("hr", "spend", false)), ctx(st("hr"))))
      .toBeNull();
    expect(seatsAudit(a({ kind: "reset", seat: "hr" }),
      ctx(run(set("hr", "spend", false)))))
      .toMatchObject({ action: "setup.insights-seat-reset" });
  });
});

describe("the explain drawer", () => {
  it("keeps its contract for every seat, with and without changes", () => {
    const s = run(set("hr", "social", false), set("manager", "website",
      true), set("hr", "social", true), { kind: "reset", seat: "manager" });
    for (const lang of ["en", "ar"] as const) {
      for (const log of [[], s.insSeats]) {
        for (const r of ROLES) {
          const e = explainSeat(r, log as SeatsEvent[], lang);
          expect([r, contractProblems(e)]).toEqual([r, []]);
        }
      }
    }
    const hr = explainSeat("hr", run(set("hr", "social", false)).insSeats,
      "en");
    expect(hr.result.value).toMatchObject({ kind: "count", n: 5 });
  });
});

describe("the privacy summary", () => {
  const imp = (data: "website" | "social", on: string): InsEvent => ({
    kind: "import", data, origin: "demo", owner: "demo-company-account",
    accountType: "company", label: "demo", rows: [], seq: 1, by: "e1",
    on }) as InsEvent;
  it("counts the logs it reads", () => {
    const log: InsEvent[] = [imp("website", "2026-11-01"),
      { kind: "report", data: "website", format: "pdf", seq: 2, by: "e1",
        on: "2026-11-02" },
      { kind: "clear", data: "website", seq: 3, by: "e1", on: "2026-11-03" },
      imp("social", "2026-11-04")];
    const p = privacySummary({ insLog: log, insViews: [1, 2],
      insRules: [1], insSched: [1, 2, 3], insSeats: [1] });
    expect([p.imports, p.clears, p.reports]).toEqual([2, 1, 1]);
    expect([p.views, p.rules, p.schedules, p.seatChanges])
      .toEqual([2, 1, 3, 1]);
    expect(p.lines[0]?.active).toBeNull();
    expect(p.lines[1]?.active?.origin).toBe("demo");
    expect(p.lines[1]?.active?.rows).toBeGreaterThan(0);
    expect((p.lines[1]?.active?.from ?? "") <=
      (p.lines[1]?.active?.to ?? "")).toBe(true);
  });
  it("is empty on an empty state, with logs missing", () => {
    const p = privacySummary({ insLog: [] });
    expect([p.imports, p.views, p.rules, p.schedules, p.seatChanges])
      .toEqual([0, 0, 0, 0, 0]);
    expect(p.lines.every((x) => x.active === null)).toBe(true);
  });
  it("lists the refused person columns", () => {
    expect(PERSON_COLUMNS).toContain("email");
    expect(PERSON_COLUMNS).toContain("ip_address");
  });
});

describe("the words", () => {
  const pairs = Object.entries(WORDS_SEATS) as [WordKey,
    readonly [string, string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has English and Arabic with the same holes, merged into WORDS", () => {
    expect(pairs.length).toBeGreaterThan(60);
    for (const [k, [en, ar]] of pairs) {
      expect([k, en.trim() === "", ar.trim() === ""])
        .toEqual([k, false, false]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect(WORDS[k]).toBe(WORDS_SEATS[k as keyof typeof WORDS_SEATS]);
      expect(k).toMatch(/^(se|pv)\./);
    }
    expect(say("ar", "se.reset", { seat: "x" })).not.toMatch(/\{/);
  });
  it("makes no claim and says 'approved' nowhere", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/compliant|certified|GDPR|PDPL|approved/i);
    expect(all).not.toMatch(/\bapprov|regulator|certif/i);
  });
  it("has a word for every refusal, role and capability", () => {
    for (const c of ["INS_SEAT_NOT_GM", "INS_SEAT_BAD_SEAT",
      "INS_SEAT_NEEDS_DATA", "INS_SEAT_SPEND_NEEDS_DATA",
      "INS_SEAT_NO_CHANGE"]) expect(`se.err.${c}`).toSatisfy(
      (k: string) => k in WORDS);
    for (const r of ROLES) expect(`se.role.${r}`).toSatisfy(
      (k: string) => k in WORDS);
    for (const c of CAPS) expect(`se.cap.${c}`).toSatisfy(
      (k: string) => k in WORDS);
  });
  it("has two areas, for the office seats", () => {
    expect(AREAS_SEATS.map((a) => a.id)).toEqual(["insights.access",
      "insights.privacy"]);
    for (const a of AREAS_SEATS) {
      expect(a.roles).toEqual(["hr", "gm", "manager"]);
      expect(a.noIt).toBe(true);
      expect(a.label.ar).toMatch(/[؀-ۿ]/);
    }
  });
});
