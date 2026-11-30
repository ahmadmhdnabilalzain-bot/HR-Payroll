import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_AI_SETTINGS, MONEY_MASK, type AiAuditRecord,
  type AiResponse } from "@payroll/ai";
import type { Ctx } from "../../src/assist/answer-types";
import { askAssistant } from "../../src/assist/ai/ask";
import { createDemoModel, DEMO_MODEL_INFO }
  from "../../src/assist/ai/demo-model";
import { respond } from "../../src/assist/respond";
import { RULES } from "../../src/assist/rules";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";

const d = buildDemoSource().at({});
const ROLES: Role[] = ["employee", "manager", "hr", "gm", "it"];
const ctx = (role: Role, lang: "en" | "ar" = "en"): Ctx => ({ d,
  s: { ...INITIAL, role }, role, lang, me: personFor(d, role) });
const opts = (over: Partial<Parameters<typeof askAssistant>[2]> = {}) => ({
  settings: DEFAULT_AI_SETTINGS, requestId: "r1", on: "2026-11-30",
  hideAmounts: false, ...over });

const moneyOf = (r: AiResponse) => r.lines.flatMap((l) =>
  l.kind === "money" ? [[l.label, l.fils] as const] : []);
const allText = (r: AiResponse) => r.lines.map((l) =>
  l.kind === "text" ? l.text : l.label).join("\n");

describe("the Demo model", () => {
  it("is labelled, offline and never answers for another seat", async () => {
    expect(DEMO_MODEL_INFO.label.en).toBe("Demo model");
    expect(DEMO_MODEL_INFO.kind).toBe("demo");
    expect(DEMO_MODEL_INFO.calls).toBe("none");
    const m = createDemoModel(ctx("hr"));
    const a = await m.answer({ requestId: "x", seat: "employee",
      lang: "en", prompt: "headcount" as never, hideAmounts: false });
    expect(a.path).toEqual({ kind: "denied", ruleId: "none",
      why: "seat" });
    expect(a.lines).toEqual([]);
  });

  it("holds no fetch call in its source", () => {
    for (const f of ["demo-model.ts", "ask.ts"]) {
      const src = readFileSync(join(process.cwd(), "src/assist/ai", f),
        "utf8");
      expect(src).not.toContain("fetch(");
      expect(src).not.toContain("Date.now");
    }
  });
});

describe("askAssistant matches respond() exactly", () => {
  for (const role of ROLES) {
    it(`for the ${role} seat, every rule, both languages`, async () => {
      for (const r of RULES) {
        for (const lang of ["en", "ar"] as const) {
          const q = r.examples[lang][0]!;
          const want = respond(q, ctx(role, lang));
          const t = await askAssistant(q, ctx(role, lang), opts());
          const p = t.response.path;
          expect(t.outcome).toEqual(want);
          if (want.kind === "answer") {
            expect([r.id, role, p]).toEqual([r.id, role, { kind: "rules",
              ruleId: want.rule.id, score: want.score,
              scope: want.rule.scope }]);
            const wantMoney = want.answer.lines.flatMap((l) =>
              l.kind === "money" ? [[l.label, BigInt(l.value)]] : []);
            expect(moneyOf(t.response)).toEqual(wantMoney);
            expect(t.response.records.map((x) => x.href))
              .toEqual(want.answer.records.map((x) => x.href));
          } else if (want.kind === "denied") {
            expect(p).toEqual({ kind: "denied", ruleId: want.rule.id,
              why: want.pay ? "pay-it" : "seat" });
            expect(moneyOf(t.response)).toEqual([]);
          } else {
            expect(p.kind).toBe("none");
          }
        }
      }
    });
  }

  it("gives the IT seat no money and no amount for a pay rule", async () => {
    for (const r of RULES.filter((x) => x.pay === true)) {
      for (const lang of ["en", "ar"] as const) {
        const t = await askAssistant(r.examples[lang][0]!,
          ctx("it", lang), opts());
        expect(t.response.path).toEqual({ kind: "denied", ruleId: r.id,
          why: "pay-it" });
        expect(moneyOf(t.response)).toEqual([]);
        expect(allText(t.response)).not.toMatch(/\d{1,3}(,\d{3})+\.\d\d/);
      }
    }
  });
});

describe("the guards around the Demo model", () => {
  const net = RULES.find((r) => r.id === "company.net-pay")!;

  it("removes money when Hide amounts is on", async () => {
    const t = await askAssistant(net.examples.en[0]!, ctx("hr"),
      opts({ hideAmounts: true }));
    expect(moneyOf(t.response)).toEqual([]);
    expect(t.response.guard.masked).toBe(true);
    expect(allText(t.response)).toContain(MONEY_MASK);
    expect(allText(t.response)).not.toContain("933,730.94");
  });

  it("shows the money when Hide amounts is off", async () => {
    const t = await askAssistant(net.examples.en[0]!, ctx("hr"), opts());
    expect(moneyOf(t.response).length).toBeGreaterThan(0);
    expect(t.response.guard.masked).toBe(false);
  });

  it("stops at the switch and never calls the model", async () => {
    let calls = 0;
    const t = await askAssistant("headcount", ctx("hr"), opts({
      settings: { ...DEFAULT_AI_SETTINGS, enabled: false },
      audit: () => { calls += 1; } }));
    expect(t.response.path).toEqual({ kind: "guard",
      code: "switched-off" });
    expect(t.outcome).toBeNull();
    expect(calls).toBe(1);
  });

  it("redacts an email before the model sees it", async () => {
    const t = await askAssistant(
      "headcount for sara@example.com please", ctx("hr"), opts());
    expect(t.response.guard.redactions.email).toBe(1);
    expect(t.response.guard.redactionTotal).toBeGreaterThanOrEqual(1);
    const clean = await askAssistant("headcount", ctx("hr"), opts());
    expect(clean.response.guard.redactionTotal).toBe(0);
  });

  it("writes one audit record per question, never the words", async () => {
    const rows: AiAuditRecord[] = [];
    const q = "how many staff for sara@example.com";
    await askAssistant(q, ctx("hr"), opts({ requestId: "a1",
      audit: (r) => rows.push(r) }));
    expect(rows).toHaveLength(1);
    expect(rows[0]!.requestId).toBe("a1");
    expect(rows[0]!.providerId).toBe("demo-model");
    const json = JSON.stringify(rows[0]);
    expect(json).not.toContain("sara");
    expect(json).not.toContain("how many");
  });
});
