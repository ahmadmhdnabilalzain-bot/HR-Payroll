import { DEFAULT_AI_SETTINGS } from "@payroll/ai";
import { describe, expect, it } from "vitest";
import { askAssistant } from "../../src/assist/ai/ask";
import { WORDS_AI } from "../../src/assist/ai/words-ai";
import type { Ctx } from "../../src/assist/answer-types";
import { ASSIST_INITIAL, reduceAssist, type AssistEntry }
  from "../../src/assist/assist-state";
import { assistAudit } from "../../src/assist/audit";
import { WORDS, say } from "../../src/assist/words";
import { buildDemoSource } from "../../src/demo/data/adapter";
import type { AuditAddition } from "../../src/demo/audit-state";
import { INITIAL, type Role } from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";

const d = buildDemoSource().at({});
const ctx = (role: Role): Ctx => ({ d, s: { ...INITIAL, role }, role,
  lang: "en", me: personFor(d, role) });
const make = (action: string, area: AuditAddition["area"], subject: {
  kind: string; id: string; label: string }, summary: string) =>
  ({ action, area, actorId: "x", on: "2026-10-27", subject, summary });
const SENTINEL = "zebra-sentinel-4711";

describe("words-ai", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("has both languages with the same holes, merged into WORDS", () => {
    for (const [k, [en, ar]] of Object.entries(WORDS_AI)) {
      expect([k, en.trim() !== "", /[؀-ۿ]/.test(ar)]).toEqual([k, true,
        true]);
      expect([k, holes(ar)]).toEqual([k, holes(en)]);
      expect(k in WORDS).toBe(true);
    }
    expect(say("ar", "ai.rulesUsed")).toBe("القواعد المستخدمة");
  });
  it("never claims real AI or 'approved'", () => {
    const en = Object.values(WORDS_AI).map((p) => p[0]).join("\n");
    expect(en).not.toMatch(/\bAI\b|artificial|intelligen|smart|LLM|GPT/i);
    expect(en).not.toMatch(/powered/i);
    expect(en).not.toMatch(/\bapprov/i);
  });
});

describe("the switch", () => {
  it("starts on, flips, and logs who and the state", () => {
    expect(ASSIST_INITIAL.aiSettings).toEqual(DEFAULT_AI_SETTINGS);
    const s = reduceAssist(ASSIST_INITIAL, { type: "assist-ai-settings",
      enabled: false, by: "emp-9", on: "2026-10-27" });
    expect(s.aiSettings.enabled).toBe(false);
    expect(s.assistLog.map((e) => [e.kind, e.ref, e.seq]))
      .toEqual([["switch", "off", 1]]);
    const line = assistAudit({ type: "assist-ai-settings", enabled: false,
      by: "emp-9", on: "2026-10-27" }, make, "Someone");
    expect(line.action).toBe("people.assistant-switched");
    expect(line.summary).toContain("off");
  });
});

describe("audit lines never hold the question", () => {
  const base = { kind: "ask", by: "e", on: "2026-10-27",
    provider: "Demo model", masked: true, removed: 1 } as const;
  const refs: [string, AssistEntry["path"]][] = [
    ["own.leave-balance", "rules"], ["denied:company.net-pay", "denied"],
    ["none", "none"], ["guard:switched-off", "guard"]];
  it("records provider, path and flags only", () => {
    for (const [ref, path] of refs) {
      const l = assistAudit({ type: "assist-log", entry: { ...base, ref,
        ...(path === undefined ? {} : { path }) } }, make, "Sam");
      expect(l.summary).not.toContain(SENTINEL);
      expect(l.summary).toContain("Demo model");
      expect(l.summary).toContain("1 identifier removed");
      expect(l.summary).toContain("amounts masked");
    }
    const g = assistAudit({ type: "assist-log", entry: { ...base,
      ref: "guard:switched-off" } }, make, "Sam");
    expect(g.summary).toContain("stopped before answering");
  });
});

describe("askAssistant through the page's door", () => {
  const opts = { requestId: "q-1", on: "2026-10-27", hideAmounts: false };
  it("answers from the rules with the Demo model", async () => {
    const t = await askAssistant("What is my leave balance?",
      ctx("employee"), { ...opts, settings: DEFAULT_AI_SETTINGS });
    expect(t.response.path.kind).toBe("rules");
    expect(t.response.provider.label.en).toBe("Demo model");
  });
  it("stops at the switch with a guard turn that has words", async () => {
    const t = await askAssistant(`What is my leave balance? ${SENTINEL}`,
      ctx("employee"), { ...opts, settings: { ...DEFAULT_AI_SETTINGS,
        enabled: false } });
    expect(t.response.path).toEqual({ kind: "guard",
      code: "switched-off" });
    expect(`ai.guard.switched-off` in WORDS).toBe(true);
    expect(t.response.lines).toEqual([]);
  });
});
