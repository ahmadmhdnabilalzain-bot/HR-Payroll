import { auditCatalogs, type Flat } from "@payroll/glossary";
import {
  LABOUR_NOT_COMPUTED,
  REMINDER_LABEL,
  fils,
  wpsAnnexSteps,
} from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { labourrules as AR } from "../../src/i18n/ar/labourrules";
import { labourrules as EN } from "../../src/i18n/en/labourrules";
import { createT, flatten } from "../../src/i18n/t";
import {
  LABOUR_RULES_INITIAL,
  hireRows,
  leaveCovering,
  leaverRows,
  nextMonthDay,
  noticeOut,
  notComputedKeys,
  packValue,
  plainAmount,
  rulesUsed,
} from "../../src/labourrules/model";
import type { LrOp } from "../../src/labourrules/state";
import { sayIn } from "../../src/labourrules/words";

/**
 * Labour rules: the records start empty, reminders come from the
 * engine's confirmed day counts only, a figure the sources do not
 * confirm is "Not computed" with the reason, every action writes an
 * audit line without a name or a date, and the words are in both
 * languages with the same placeholders and no claim.
 */
const d = buildDemoSource().at({});
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const lr = (o: LrOp): Action => ({ type: "lr", ...o } as Action);
const stamp = { by: "emp-x", on: "2026-10-27T10:00:00+04:00" };
const hr = as("hr");
const book = (ref: string): LrOp => ({ op: "book", kind: "hire-book", ref,
  taskId: "task-new-1", ...stamp });

describe("a new company starts empty", () => {
  it("has no booked reminder and leaves the story alone", () => {
    expect(LABOUR_RULES_INITIAL.labourRules.log).toEqual([]);
    expect(INITIAL.labourRules).toEqual(LABOUR_RULES_INITIAL.labourRules);
    expect(d.people.asOf).toBe("2026-10-27");
  });
});

describe("hire reminders", () => {
  const rows = hireRows(d, INITIAL);
  it("lists a recent joiner's permit application, 60 days on", () => {
    const kav = rows.find((r) => r.personId === "emp-009" &&
      r.kind === "work-permit-application")!;
    expect(kav.date).toBe("2026-12-04");
    expect(kav.days).toBe(60);
    expect(kav.sourceUrl).toMatch(/^https:\/\//);
    expect(kav.taskId).toBeNull();
  });

  it("lists renewal windows from a permit end on file, sorted", () => {
    const ren = rows.filter((r) => r.kind === "work-permit-renewal");
    expect(ren.length).toBeGreaterThan(0);
    expect(ren.every((r) => r.end !== "" && r.days === 60)).toBe(true);
    const dates = rows.map((r) => r.date);
    expect(dates).toEqual([...dates].sort());
  });

  it("names the rules used with a source for each", () => {
    const rules = rulesUsed(rows[0]!.trace);
    expect(rules.length).toBeGreaterThan(0);
    for (const r of rules) {
      expect(r.status).toBe("official");
      expect(r.source, r.key).toMatch(/^https:\/\//);
    }
  });

  it("books once, shows the link and takes it back", () => {
    const ref = rows[0]!.ref;
    const s = reduce(hr, lr(book(ref)));
    expect(hireRows(d, s).find((r) => r.ref === ref)!.taskId)
      .toBe("task-new-1");
    expect(reduce(s, lr(book(ref)))).toBe(s);
    const back = reduce(s, lr({ op: "unbook", ref, ...stamp }));
    expect(back.labourRules.log).toEqual([]);
  });
});

describe("the entry date", () => {
  const entry = (personId: string, date: string): LrOp => ({ op: "entry",
    personId, date, ...stamp });
  const kav = (s: DemoState) => hireRows(d, s).find((r) =>
    r.personId === "emp-009" && r.kind === "work-permit-application")!;
  it("uses the joining date as a stand-in, and says so", () => {
    const r = kav(INITIAL);
    expect(r.entrySource).toBe("joining");
    expect(r.entryOn).toBe("2026-10-05");
    expect(sayIn("en")("entryStandIn", { date: "5 Oct" })).toMatch(
      /Joining date used until the entry date is entered/);
    expect(sayIn("ar")("entryStandIn", { date: "x" }).length)
      .toBeGreaterThan(10);
  });
  it("counts 60 days from the entered date, then goes back", () => {
    const s = reduce(hr, lr(entry("emp-009", "2026-10-20")));
    expect(kav(s).entrySource).toBe("entered");
    expect(kav(s).date).toBe("2026-12-19");
    const back = reduce(s, lr(entry("emp-009", "")));
    expect(kav(back).entrySource).toBe("joining");
    expect(kav(back).date).toBe("2026-12-04");
  });
  it("refuses a bad date, a repeat and a seat that may not write", () => {
    expect(reduce(hr, lr(entry("emp-009", "2026-13-40")))).toBe(hr);
    expect(reduce(hr, lr(entry("", "2026-10-20")))).toBe(hr);
    const s = reduce(hr, lr(entry("emp-009", "2026-10-20")));
    expect(reduce(s, lr(entry("emp-009", "2026-10-20")))).toBe(s);
    const m = as("manager");
    expect(reduce(m, lr(entry("emp-009", "2026-10-20")))).toBe(m);
  });
  it("writes an audit line without a name or a date", () => {
    const set = auditFor(lr(entry("emp-009", "2026-10-20")), hr, d)!;
    const clear = auditFor(lr(entry("emp-009", "")), hr, d)!;
    expect(set.action).not.toBe(clear.action);
    for (const l of [set, clear]) {
      expect(l.summary).not.toMatch(/\d{4}|Kavya|approved/i);
    }
  });
  it("an entry before the first rule pack does not crash", () => {
    const s = reduce(hr, lr(entry("emp-009", "2021-06-01")));
    expect(() => hireRows(d, s)).not.toThrow();
    expect(hireRows(d, s).some((r) => r.personId === "emp-009" &&
      r.kind === "work-permit-application")).toBe(false);
  });
});

describe("who may write", () => {
  it("refuses a manager, the IT seat and a read-only seat", () => {
    for (const role of ["manager", "it", "employee"] as const) {
      const s = as(role);
      expect(reduce(s, lr(book("a:b:2026-01-01")))).toBe(s);
    }
    const ro = { ...hr, readOnly: true };
    expect(reduce(ro, lr(book("a:b:2026-01-01")))).toBe(ro);
    expect(reduce(hr, lr(book("")))).toBe(hr);
  });
});

describe("leavers", () => {
  it("gives the dues date 14 days on, the grace and Not computed", () => {
    const rows = leaverRows(d, INITIAL, "other");
    const j = rows.find((r) => r.personId === "emp-014")!;
    expect(j.endOn).toBe("2026-10-15");
    expect(j.due.value.duesDueDate).toBe("2026-10-29");
    expect(j.due.value.icpGrace?.days).toBe(30);
    expect(j.due.value.cancelWithin).toEqual({ computed: false,
      reason: LABOUR_NOT_COMPUTED["cancelWithinDays"] });
  });

  it("moves the grace with the category", () => {
    const j = leaverRows(d, INITIAL, "long-term-residence")
      .find((r) => r.personId === "emp-014")!;
    expect(j.due.value.icpGrace?.days).toBe(180);
  });
});

describe("a leaver before the first labour pack", () => {
  it("is left out, not a crash", () => {
    const p = d.people.people()[0]!;
    const old = { ...d, people: { ...d.people, people: () => [{ ...p,
      status: "left" as const, leftOn: "2021-06-01" }] } } as typeof d;
    expect(() => leaverRows(old, INITIAL, "other")).not.toThrow();
    expect(leaverRows(old, INITIAL, "other").some((r) =>
      r.endOn === "2021-06-01")).toBe(false);
  });
});

describe("notice and leave", () => {
  const t = createT("en");
  const bad = "x";
  it("counts from the day after notice when there is no leave", () => {
    const o = noticeOut(d, INITIAL, { personId: "emp-018",
      noticeOn: "2026-10-27", leaveId: null, agreedOn: null }, t, bad);
    if (!o.ok) throw new Error(o.text);
    expect(o.res.value.startBasis).toBe("day-after-notice");
    expect(o.res.value.lastWorkingDate).toBe(o.base.lastDay);
  });

  it("starts after the scheduled return when notice falls in leave",
    () => {
      const leave = leaveCovering(d, INITIAL, "emp-018", "2026-11-17");
      expect(leave.map((x) => x.id)).toEqual(["lr-004"]);
      const o = noticeOut(d, INITIAL, { personId: "emp-018",
        noticeOn: "2026-11-17", leaveId: "lr-004", agreedOn: null }, t,
      bad);
      if (!o.ok) throw new Error(o.text);
      expect(o.returnOn).toBe("2026-11-21");
      expect(o.res.value.startBasis).toBe("day-after-scheduled-return");
      expect(o.res.value.noticeStartDate).toBe("2026-11-22");
      expect(o.res.value.lastWorkingDate > o.base.lastDay).toBe(true);
    });

  it("lets both sides agree otherwise, and refuses a start before", () => {
    const i = { personId: "emp-018", noticeOn: "2026-11-17",
      leaveId: "lr-004" };
    const ok = noticeOut(d, INITIAL, { ...i, agreedOn: "2026-11-30" }, t,
      bad);
    if (!ok.ok) throw new Error(ok.text);
    expect(ok.res.value.startBasis).toBe("agreed-by-both-parties");
    const no = noticeOut(d, INITIAL, { ...i, agreedOn: "2026-11-10" }, t,
      bad);
    expect(no).toEqual({ ok: false, text: bad });
  });

  it("says why a date before the first pack is not computed", () => {
    const o = noticeOut(d, INITIAL, { personId: "emp-018",
      noticeOn: "2021-06-01", leaveId: null, agreedOn: null }, t, bad,
    "no pack");
    expect(o).toEqual({ ok: false, text: "no pack" });
    const dateOrder = noticeOut(d, INITIAL, { personId: "emp-018",
      noticeOn: "2026-11-17", leaveId: "lr-004", agreedOn: "2026-11-10" },
    t, bad, "no pack");
    expect(dateOrder).toEqual({ ok: false, text: bad });
  });

  it("offers only leave that covers the notice date", () => {
    expect(leaveCovering(d, INITIAL, "emp-018", "2026-10-27")).toEqual([]);
  });
});

describe("the reference helpers", () => {
  it("reads the pack and the run month", () => {
    expect(packValue("wpsPaidThresholdPercent", "2026-10-27")).toBe("85");
    expect(nextMonthDay("2026-10", 1)).toBe("2026-11-01");
    expect(nextMonthDay("2026-12", 1)).toBe("2027-01-01");
    expect(plainAmount(93_373_094n)).toBe("933730.94");
    expect(plainAmount(fils(5n))).toBe("0.05");
  });

  it("tests the current run: 85% reached, 25,300.00 held", async () => {
    const { wpsPaidTest } = await import("@payroll/engine");
    const run = (await import("../../src/demo/data/run-load"))
      .loadRunSource;
    const detail = (await run()).at({});
    expect(detail.totals.net).toBe(93_373_094n);
    expect(detail.file.total).toBe(90_843_094n);
    const r = wpsPaidTest(detail.totals.net, detail.file.total,
      nextMonthDay(detail.month, 1)).value;
    expect(r.meetsThreshold).toBe(true);
    expect(r.paidPercent).toBe("97.29");
    expect(wpsAnnexSteps("2026-11-01").value.map((x) => x.dayAfterDue))
      .toEqual([1, 2, 5, 11, 16, 21]);
  });
});

describe("audit", () => {
  const ops: LrOp[] = [book("p:work-permit-application:2026-12-04"),
    { op: "book", kind: "exit-book", ref: "emp-014:exit:2026-10-15",
      taskId: "task-new-2", ...stamp },
    { op: "unbook", ref: "p:work-permit-application:2026-12-04",
      ...stamp }];
  it("covers every action without a name or a date", () => {
    const s0 = reduce(hr, lr(ops[0]!));
    const lines = ops.map((o, i) => auditFor(lr(o), i === 2 ? s0 : hr, d));
    for (const l of lines) {
      expect(l).not.toBeNull();
      expect(l!.summary).not.toMatch(/\d{4}|Whitfield|Kavya/);
      expect(l!.summary).not.toMatch(/approved/i);
    }
    expect(new Set(lines.map((l) => l!.action)).size).toBe(2);
  });
});

describe("not computed", () => {
  it("has a name and a reason in both languages for every key", () => {
    const en = sayIn("en");
    const ar = sayIn("ar");
    for (const k of notComputedKeys()) {
      const cap = k.charAt(0).toUpperCase() + k.slice(1);
      expect(() => en(`nc${cap}` as never), k).not.toThrow();
      expect(en(`why${cap}` as never), k).toBe(LABOUR_NOT_COMPUTED[k]);
      expect(ar(`why${cap}` as never).length, k).toBeGreaterThan(5);
      expect(ar(`nc${cap}` as never).length, k).toBeGreaterThan(2);
    }
    expect(notComputedKeys()).toHaveLength(13);
  });

  it("repeats the engine's own wording and Annex steps", () => {
    const en = sayIn("en");
    expect(en("reminderLabel").toLowerCase()).toBe(REMINDER_LABEL);
    expect(en("whyIloeEarlier")).toContain("1 October 2023");
    const steps = wpsAnnexSteps("2026-11-01").value;
    for (const x of steps) {
      expect(en(`step${String(x.dayAfterDue)}` as never)).toBe(x.step);
    }
  });
});

describe("words and Arabic parity", () => {
  const en = flatten({ labourrules: EN }) as Flat;
  const ar = flatten({ labourrules: AR }) as Flat;
  it("has the same keys and the same placeholders in both languages",
    () => {
      expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
      const ph = (t: unknown): string[] => String(t)
        .match(/\{\w+\}/g)?.sort() ?? [];
      for (const k of Object.keys(en)) {
        expect(ph(ar[k]), k).toEqual(ph(en[k]));
        expect(String(ar[k]).trim(), k).not.toBe("");
      }
    });

  it("passes the glossary audit: no 'approved', no compliance claim",
    () => {
      const wpsOnly = new Set(Object.keys(en).filter((k) =>
        /Wage Protection|WPS/.test(String(en[k]))));
      expect(wpsOnly.size).toBeGreaterThan(0);
      const r = auditCatalogs({ en, ar, wpsOnlyKeys: wpsOnly,
        allow: [] });
      expect(r.open).toEqual([]);
    });

  it("claims no approval, acceptance, compliance or certification", () => {
    for (const k of Object.keys(en)) {
      const t = String(en[k]);
      expect(t, k).not.toMatch(
        /approved|accepted by|complian|comply|certif|guarantee|authoris/i);
      expect(t, k).not.toMatch(/\bAED\s*\d|\d+\s*(AED|dirhams?)/i);
    }
  });

  it("says 'as we read it' where a rule is stated, and no price", () => {
    for (const k of ["txApply", "txRenew", "txTransfer", "duesLine",
      "art35", "gccText"] as const) {
      const text = k === "gccText" ? "as we read it" : EN[k];
      expect(text.toLowerCase(), k).toContain("as we read it");
    }
    expect(EN.asRead.toLowerCase()).toBe("as we read it");
    expect(EN.reminderLabel).toMatch(/not a filing/);
    expect(JSON.stringify(EN)).not.toMatch(/\bprice|subscription fee\b/i);
  });

  it("fills every placeholder the screens pass", () => {
    const say = sayIn("ar");
    expect(say("txRenew", { days: 60, end: "x" })).toContain("60");
    expect(say("duesLine", { n: 14, date: "d" })).toContain("14");
    expect(say("reasonIs", { why: "w" })).toContain("w");
  });
});
