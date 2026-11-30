import { describe, expect, it } from "vitest";
import type { Ctx } from "../../src/assist/answer-types";
import type { AuditAddition } from "../../src/demo/audit-state";
import { assistAudit } from "../../src/assist/audit";
import { ASSIST_INITIAL, reduceAssist } from "../../src/assist/assist-state";
import { bestRule, mayAsk, nearestRules, suggestions }
  from "../../src/assist/match";
import { respond } from "../../src/assist/respond";
import { ROLE_WORD, RULES } from "../../src/assist/rules";
import { WORDS, say } from "../../src/assist/words";
import { SCAN_WORDS } from "../../src/assist/receipt/words-scan";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { annualNow, personFor } from "../../src/demo/time-off";
import { createT } from "../../src/i18n/t";
import { dayCountVars } from "../../src/people/words";

const d = buildDemoSource().at({});
const ROLES: Role[] = ["employee", "manager", "hr", "gm", "it"];
const ctx = (role: Role, lang: "en" | "ar" = "en"): Ctx => ({ d,
  s: { ...INITIAL, role }, role, lang, me: personFor(d, role) });

describe("the rule table", () => {
  it("has unique ids, both languages and at least two examples", () => {
    expect(new Set(RULES.map((r) => r.id)).size).toBe(RULES.length);
    for (const r of RULES) {
      expect([r.id, r.text[0] !== "" && r.text[1] !== ""]).toEqual([r.id,
        true]);
      expect([r.id, r.reads[0] !== "" && r.reads[1] !== ""]).toEqual([r.id,
        true]);
      expect([r.id, r.who.length > 0]).toEqual([r.id, true]);
      expect([r.id, r.examples.en.length >= 2]).toEqual([r.id, true]);
      expect([r.id, r.examples.ar.length >= 2]).toEqual([r.id, true]);
      for (const q of r.examples.ar) expect(q).toMatch(/[؀-ۿ]/);
    }
  });

  it("holds every example to its own rule, in both languages", () => {
    for (const r of RULES) {
      for (const role of r.who) {
        for (const lang of ["en", "ar"] as const) {
          for (const q of r.examples[lang]) {
            const o = respond(q, ctx(role, lang));
            expect([r.id, role, q, o.kind]).toEqual([r.id, role, q,
              "answer"]);
            if (o.kind === "answer") {
              expect([r.id, role, q, o.rule.id]).toEqual([r.id, role, q,
                r.id]);
              expect(o.answer.ruleId).toBe(r.id);
              expect(o.answer.lines.length).toBeGreaterThan(0);
              expect(o.answer.steps.length).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });

  it("answers every rule for every role that may ask it", () => {
    for (const r of RULES) {
      expect(r.who.every((w) => ROLES.includes(w))).toBe(true);
    }
  });
});

describe("roles", () => {
  it("gives the IT manager no pay answer, ever", () => {
    for (const r of RULES.filter((x) => x.pay === true)) {
      expect([r.id, mayAsk(r, "it")]).toEqual([r.id, false]);
    }
    for (const r of RULES) for (const q of r.examples.en) {
      const o = respond(q, ctx("it"));
      if (o.kind === "answer") {
        expect(o.answer.lines.some((l) => l.kind === "money")).toBe(false);
      }
    }
    const o = respond("What was my net pay last month?", ctx("it"));
    expect(o.kind).toBe("denied");
    if (o.kind === "denied") expect(o.pay).toBe(true);
  });

  it("keeps team answers to managers and company answers to HR", () => {
    expect(respond("Who is on leave this week?", ctx("employee")).kind)
      .not.toBe("answer");
    const man = respond("Who is on leave this week?", ctx("manager"));
    const hr = respond("Who is on leave this week?", ctx("hr"));
    expect(man.kind === "answer" && man.rule.id).toBe("team.on-leave");
    expect(hr.kind === "answer" && hr.rule.id).toBe("company.on-leave");
    const q = "What is our headcount?";
    expect(respond(q, ctx("employee")).kind).toBe("denied");
    expect(respond(q, ctx("manager")).kind).toBe("denied");
    expect(respond(q, ctx("gm")).kind).toBe("answer");
  });

  it("an employee only gets own-record answers", () => {
    for (const r of RULES.filter((x) => x.who.includes("employee"))) {
      expect(r.scope).toBe("own");
    }
  });

  it("offers each role only the questions it may ask", () => {
    for (const role of ROLES) {
      const q = suggestions(role, "en");
      expect(q).toHaveLength(RULES.filter((r) => mayAsk(r, role)).length);
      for (const x of q) expect(bestRule(x, role)).not.toBeNull();
    }
  });
});

describe("answers never invent a number", () => {
  it("the leave answer is the leave record's own days", () => {
    const o = respond("What is my leave balance?", ctx("employee"));
    const b = annualNow(d, { ...INITIAL, role: "employee" },
      personFor(d, "employee"));
    expect(o.kind).toBe("answer");
    if (o.kind === "answer" && b !== null) {
      const line = o.answer.lines[0];
      const left = createT("en")("timeoff.annualLeft",
        dayCountVars(b.availableDays, "en"));
      expect(line?.kind === "text" && line.text).toContain(left);
    }
  });

  it("the pay answer is the run's net total, as fils", () => {
    const o = respond("How much is the payroll total?", ctx("hr"));
    expect(o.kind).toBe("answer");
    if (o.kind === "answer") {
      const m = o.answer.lines.find((l) => l.kind === "money");
      expect(m?.kind === "money" && m.value).toBe(d.headline().netTotalFils);
      expect(o.answer.records[0]?.href).toMatch(/^#\//);
    }
  });

  it("every record carries a link", () => {
    for (const r of RULES) for (const role of r.who) {
      const o = respond(r.examples.en[0] ?? "", ctx(role));
      if (o.kind === "answer") for (const rec of o.answer.records) {
        expect(rec.href.startsWith("#/")).toBe(true);
      }
    }
  });
});

describe("no match", () => {
  it("says so and offers the nearest rules the role may ask", () => {
    for (const role of ROLES) {
      const o = respond("tell me a joke about camels", ctx(role));
      expect(o.kind).toBe("none");
      if (o.kind === "none") {
        expect(o.nearest.length).toBeGreaterThan(0);
        expect(o.nearest.every((r) => mayAsk(r, role))).toBe(true);
        expect(o.finder).toBe(role === "hr" || role === "gm");
      }
    }
  });

  it("an empty question matches nothing", () => {
    expect(respond("   ", ctx("hr")).kind).toBe("none");
  });

  it("puts the closest rule first", () => {
    expect(nearestRules("payslip", "employee", 1)[0]?.id)
      .toMatch(/^own\.payslip/);
  });
});

describe("words and audit", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  const all = [...Object.entries(WORDS), ...Object.entries(SCAN_WORDS)];

  it("has both languages everywhere with the same holes", () => {
    for (const [k, [en, ar]] of all) {
      expect([k, en.trim() !== "", ar.trim() !== ""]).toEqual([k, true,
        true]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect([k, /[؀-ۿ]/.test(ar)]).toEqual([k, true]);
    }
  });

  it("uses the app's words and makes no claim", () => {
    const en = [...all.map(([, p]) => p[0]),
      ...RULES.flatMap((r) => [r.text[0], r.reads[0]])].join("\n");
    expect(en).not.toMatch(/\bapprov/i);
    expect(en).not.toMatch(/\bAI\b|powered|intelligen|smart|machine/i);
    expect(en).not.toMatch(/keka|compliant|certified|regulator/i);
    for (const r of Object.values(ROLE_WORD)) expect(r[1]).toMatch(/[؀-ۿ]/);
  });

  it("fills its holes", () => {
    expect(say("en", "ans.leave", { left: "3 days left" }))
      .not.toMatch(/\{/);
    expect(say("ar", "a.ruleLine", { id: "x", text: "y" }))
      .not.toMatch(/\{/);
  });

  it("logs by append and audits the rule, never the words", () => {
    const s1 = reduceAssist(ASSIST_INITIAL, { type: "assist-log",
      entry: { kind: "ask", ref: "own.leave-balance", by: "emp-001",
        on: "2026-10-27" } });
    const s2 = reduceAssist(s1, { type: "assist-log", entry: { kind: "scan",
      ref: "4/6", by: "emp-001", on: "2026-10-27" } });
    expect(s2.assistLog.map((e) => e.seq)).toEqual([1, 2]);
    const make = (action: string, area: AuditAddition["area"], subject: {
      kind: string; id: string; label: string }, summary: string) =>
      ({ action, area, actorId: "x", on: "2026-10-27", subject, summary });
    const line = assistAudit({ type: "assist-log", entry: { kind: "ask",
      ref: "denied:company.net-pay", by: "emp-001", on: "2026-10-27" } },
    make, "Someone");
    expect(line.summary).toContain("company.net-pay");
    expect(line.action).toBe("people.assistant-asked");
    const scan = assistAudit({ type: "assist-log", entry: { kind: "scan",
      ref: "4/6", by: "emp-001", on: "2026-10-27" } }, make, "Someone");
    expect(scan.summary).toContain("4/6");
  });
});
