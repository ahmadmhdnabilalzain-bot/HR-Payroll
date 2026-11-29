import { describe, expect, it } from "vitest";
import {
  ACCESS_DONE_SEED,
  addBusinessDays,
  aggregateDecisions,
  ALUMNI_SEED,
  boomerangs,
  buildDemoCompany,
  clearanceOf,
  commutingEmissions,
  credentialGuard,
  DECISIONS_SEED,
  DISTANCE_SEED,
  FACTOR_SEED,
  homeAreaOf,
  mayConfirmLastDay,
  minGroupOf,
  openOutcome,
  payParity,
  REGULATED,
  regulatedSteps,
  retentionIndicators,
  SEEDED_ENDINGS,
  settlementBeside,
  suppressRows,
  tallyAnswers,
  type EsgPerson,
  type ExitRecord,
} from "@payroll/demo-data";

const people = (): EsgPerson[] => buildDemoCompany().employees
  .filter((e) => e.leavingDate === null).map((e) => ({ id: e.id,
    gender: e.gender, grade: e.grade, basic: Number(e.basicMonthly) / 100,
    uaeNational: e.workerClass === "uae-national",
    nationality: e.nationality, homeArea: homeAreaOf(e.id), remoteDays: 24,
    leaveDays: 20 }));

describe("small groups", () => {
  it("never lets the minimum fall under five", () => {
    expect(minGroupOf(2)).toBe(5);
    expect(minGroupOf(8)).toBe(8);
    expect(minGroupOf(Number.NaN)).toBe(5);
  });

  it("hides a small row and, with a total shown, one more row", () => {
    const rows = suppressRows([{ key: "a", n: 9 }, { key: "b", n: 3 },
      { key: "c", n: 6 }], 5, true);
    expect(rows.find((r) => r.key === "b")?.why).toBe("small");
    expect(rows.find((r) => r.key === "c")?.why).toBe("secondary");
    expect(rows.find((r) => r.key === "a")?.hidden).toBe(false);
  });

  it("does not hide a second row when no total is shown", () => {
    const rows = suppressRows([{ key: "a", n: 9 }, { key: "b", n: 3 },
      { key: "c", n: 6 }], 5, false);
    expect(rows.filter((r) => r.hidden).map((r) => r.key)).toEqual(["b"]);
  });

  it("a hidden tally carries no count and no n", () => {
    const t = tallyAnswers([{ group: "x", value: "a" },
      { group: "x", value: "b" }], 5);
    expect(t[0]).toMatchObject({ hidden: true, n: null, counts: null });
  });
});

describe("business days (Art 10.4, as we read it)", () => {
  it("counts five business days across a weekend", () => {
    // Monday 14 Sep 2026 + 5 business days = Monday 21 Sep.
    expect(addBusinessDays("2026-09-14", 5)).toBe("2026-09-21");
    // Thursday 15 Oct + 5 = Thursday 22 Oct (weekend skipped).
    expect(addBusinessDays("2026-10-15", 5)).toBe("2026-10-22");
  });

  it("skips a holiday", () => {
    expect(addBusinessDays("2026-10-15", 5, ["2026-10-19"]))
      .toBe("2026-10-23");
  });
});

describe("regulated exit steps", () => {
  const ending = SEEDED_ENDINGS[0] as ExitRecord;

  it("lists three steps for a flagged resignation with a due date", () => {
    const s = regulatedSteps(ending, "2026-10-27");
    expect(s.map((x) => x.id)).toEqual(["non-objection", "notify",
      "interview"]);
    const notify = s.find((x) => x.id === "notify")!;
    expect(notify.due).toBe("2026-09-21");
    expect(notify.state).toBe("overdue");
    expect(s.find((x) => x.id === "non-objection")!.state)
      .toBe("not-needed");
    expect(s.find((x) => x.id === "interview")!.state).toBe("open");
  });

  it("an unflagged person never shows these steps", () => {
    expect(regulatedSteps({ ...ending, regulated: "none" }, "2026-10-27"))
      .toEqual([]);
  });

  it("notifying and a complete interview close the steps", () => {
    const answers = Object.fromEntries(["reason", "conduct", "handover",
      "advice", "return"].map((k) => [k, "answered"]));
    const s = regulatedSteps({ ...ending,
      notified: { reference: "R1", on: "2026-09-18", proofFile: "p.pdf" },
      interview: { heldOn: "2026-10-13", heldBy: "HR", answers,
        fileName: "x.pdf" } }, "2026-10-27");
    expect(s.find((x) => x.id === "notify")!.state).toBe("done");
    expect(s.find((x) => x.id === "interview")!.state).toBe("done");
  });

  it("an incomplete interview is not done", () => {
    const s = regulatedSteps({ ...ending, interview: { heldOn: "2026-10-13",
      heldBy: "HR", answers: { reason: "x" }, fileName: "x.pdf" } },
    "2026-10-27");
    expect(s.find((x) => x.id === "interview")!.state).toBe("open");
  });

  it("a termination of an Authorised Individual needs the non-objection",
    () => {
      const t: ExitRecord = { ...ending, regulated: "authorised-individual",
        endKind: "termination", noticeReceivedOn: null, lastDay: "2026-12-31" };
      expect(mayConfirmLastDay(t)).toBe(false);
      expect(regulatedSteps(t, "2026-11-29")[0]!.state).toBe("open");
      const ok = { ...t,
        nonObjection: { reference: "NO-1", on: "2026-11-30" } };
      expect(mayConfirmLastDay(ok)).toBe(true);
    });

  it("a resignation or an other role can always be confirmed", () => {
    expect(mayConfirmLastDay(ending)).toBe(true);
    expect(mayConfirmLastDay({ ...ending, regulated: "none",
      endKind: "termination" })).toBe(true);
  });

  it("flags are entered, and the seeded leaver is one of them", () => {
    expect(REGULATED["emp-014"]).toBe("material-risk-taker");
    expect(ACCESS_DONE_SEED["emp-014"]).toBeDefined();
  });
});

describe("the settlement is never held for clearance", () => {
  const s = { total: "AED 191,702.27", dueOn: "2026-10-29" };
  const open = clearanceOf({ checklistOpen: ["Visa cancelled"],
    equipmentHeld: 2, accessOpen: ["Core banking"], knowledgeOpen: true,
    regulatedOpen: ["Tell the Central Bank"] });
  const shut = clearanceOf({ checklistOpen: [], equipmentHeld: 0,
    accessOpen: [], knowledgeOpen: false, regulatedOpen: [] });

  it("passes the total and the due date through unchanged", () => {
    const a = settlementBeside(s, "2026-10-27", open);
    const b = settlementBeside(s, "2026-10-27", shut);
    expect(a.total).toBe(b.total);
    expect(a.dueOn).toBe(b.dueOn);
    expect(a.dueInDays).toBe(b.dueInDays);
    expect(a.held).toBe(false);
    expect(b.held).toBe(false);
  });

  it("warns when clearance is open and says it is not held", () => {
    const a = settlementBeside(s, "2026-10-27", open);
    expect(open.open).toHaveLength(5);
    expect(a.warning).toMatch(/not held/);
    expect(settlementBeside(s, "2026-10-27", shut).warning).toBeNull();
  });
});

describe("no credentials in the wiki", () => {
  const BAD = [
    "the password is Summer2026!x",
    "pwd: hunter2hunter2",
    "api key = a8f3k2m9",
    "token: 8f2a91c4d7e0b563",
    "-----BEGIN RSA PRIVATE KEY----- MIIE",
    "AKIAIOSFODNN7EXAMPLE",
    "ghp_16C7e42F292c6912E7710c838347Ae178B4a",
    "xoxb-1234567890-abcdefghij",
    "sk-abcdefghijklmnop12345678",
    "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc",
    "postgres://admin:s3cretpw@db.internal/prod",
    "card 4111 1111 1111 1111",
    "Authorization: Bearer abcdefghijklmnopqrstuv",
    "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789",
  ];
  it.each(BAD)("rejects %s", (t) => {
    expect(credentialGuard(t).ok).toBe(false);
  });

  it("passes ordinary handover text", () => {
    for (const t of [
      "Run the settlement report after 18:00 on the last working day.",
      "The shared drive folder is Operations, then Card settlement.",
      "Ask credit risk for the updated limits, then book the meeting.",
      "Call 02 555 0100 before noon; the team has 12 members.",
    ]) expect(credentialGuard(t)).toEqual({ ok: true, reasons: [] });
  });
});

describe("decision aggregates", () => {
  it("is by type and carries no person field", () => {
    const a = aggregateDecisions(DECISIONS_SEED, "2026-10-27");
    expect(a.map((x) => x.type)).toEqual(["hire", "promotion", "budget"]);
    const keys = new Set(a.flatMap((x) => Object.keys(x)));
    for (const k of ["by", "person", "manager", "owner", "recordedByRole",
      "score", "accuracy", "rank"]) expect(keys.has(k)).toBe(false);
    expect(a.find((x) => x.type === "hire")!.reviewed).toBe(2);
    expect(a.find((x) => x.type === "promotion")!.overdue).toBe(1);
  });
});

describe("retention indicators", () => {
  const base = { employeeId: "emp-005", absenceDays: 9, absenceDaysBefore: 3,
    sickDays: 6, overtime: [10, 14, 22], payPosition: 0.1, ratings: [4, 3],
    monthsSinceGradeChange: 60 };

  it("gives sentences with inputs and rule, never a score", () => {
    const r = retentionIndicators(base);
    expect(r.map((x) => x.id)).toEqual(["absence", "overtime", "pay",
      "appraisal", "stalled"]);
    for (const x of r) {
      expect(x.inputs.length).toBeGreaterThan(0);
      expect(x.rule).toMatch(/rules ret-1/);
      expect(Object.keys(x)).not.toContain("score");
    }
  });

  it("is quiet when nothing crosses a rule", () => {
    expect(retentionIndicators({ ...base, absenceDays: 2,
      absenceDaysBefore: 2, overtime: [4, 5, 5], payPosition: 0.6,
      ratings: [3, 3], monthsSinceGradeChange: 12 })).toEqual([]);
  });
});

describe("ESG", () => {
  it("shows two grade bands and hides the small one", () => {
    const p = payParity(people(), 5);
    expect(p.bands.map((b) => [b.id, b.hidden])).toEqual([["g1-4", false],
      ["g5-7", false], ["g8-10", true]]);
    expect(p.left).toEqual(["Grades 8 to 10"]);
    expect(p.companyPct).not.toBeNull();
  });

  it("prints no count per band, so a hidden band cannot be recovered", () => {
    const p = payParity(people(), 5);
    for (const b of p.bands) {
      expect(Object.keys(b)).not.toContain("n");
      expect(Object.keys(b)).not.toContain("women");
    }
  });

  it("will not compute emissions without a sourced factor", () => {
    const e = commutingEmissions(people(), DISTANCE_SEED,
      { mode: "Car", kgPerKm: 0.2, source: "  " }, 5);
    expect(e.computed).toBe(false);
    expect(e.reason).toMatch(/factor or its source/);
    expect(commutingEmissions(people(), DISTANCE_SEED, null, 5).computed)
      .toBe(false);
  });

  it("ignores a distance with no source", () => {
    const bands = DISTANCE_SEED.map((b) => ({ ...b, source: "" }));
    const e = commutingEmissions(people(), bands, FACTOR_SEED, 5);
    expect(e.computed).toBe(false);
  });

  it("computes from entered bands and shows every input", () => {
    const e = commutingEmissions(people(), DISTANCE_SEED, FACTOR_SEED, 5);
    expect(e.computed).toBe(true);
    expect(e.tonnes!).toBeGreaterThan(0);
    expect(e.inputs.every((i) => i.source.length > 0)).toBe(true);
    expect(e.method.join(" ")).toMatch(/x 2 x commuting days/);
  });
});

describe("alumni and boomerang", () => {
  it("lists only consented, un-withdrawn alumni", () => {
    const roles = [{ id: "req-002", jobKey: "relationship-manager",
      jobText: "Relationship manager", departmentId: "dept-corp" }];
    const hits = boomerangs(ALUMNI_SEED, roles);
    expect(hits.map((h) => h.alumnusId)).toEqual(["al-001", "al-004"]);
    expect(hits.find((h) => h.alumnusId === "al-004")!.reason)
      .toMatch(/same job/);
    // al-003 withdrew and al-005 never consented.
    expect(hits.some((h) => ["al-003", "al-005"].includes(h.alumnusId)))
      .toBe(false);
  });
});

describe("data room links", () => {
  const link = { id: "l1", token: "t", label: "Board", docIds: ["rd-001"],
    expiresAt: 1000, revoked: false };
  it("refuses expired, revoked and unlisted documents", () => {
    expect(openOutcome(link, "rd-001", 999)).toBe("ok");
    expect(openOutcome(link, "rd-001", 1000)).toBe("expired");
    expect(openOutcome({ ...link, revoked: true }, "rd-001", 1))
      .toBe("revoked");
    expect(openOutcome(link, "rd-002", 1)).toBe("not-in-link");
    expect(openOutcome(undefined, "rd-001", 1)).toBe("unknown");
  });
});
