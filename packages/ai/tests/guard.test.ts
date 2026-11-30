import { describe, expect, it } from "vitest";
import { createRegistry, runGuarded, MAX_QUESTION_LENGTH, MONEY_MASK,
  auditRecordOf } from "../src";
import type { AiAuditRecord, AiProvider, AiRequest, ProviderAnswer, Seat }
  from "../src";

const info = { id: "demo-model", label: { en: "Demo", ar: "تجريبي" },
  kind: "demo" as const, calls: "none" as const };
const okAnswer: ProviderAnswer = { path: { kind: "rules", ruleId: "r1",
  score: 1, scope: "own" }, lines: [{ kind: "text", text: "You have 3 days." }],
  records: [], steps: ["Read the balance."], nearest: [] };

function spy(answer: ProviderAnswer = okAnswer) {
  const seen: AiRequest[] = [];
  const p: AiProvider = { info, answer: async (r) => { seen.push(r);
    return answer; } };
  return { p, seen };
}
const mk = (p: AiProvider, enabled = true, providerId = "demo-model") => {
  const audits: AiAuditRecord[] = [];
  return { audits, deps: { providers: createRegistry([p]),
    settings: { enabled, providerId }, on: "2026-03-01",
    audit: (r: AiAuditRecord) => { audits.push(r); } } };
};
const base = { requestId: "q1", seat: "employee" as Seat, lang: "en" as const,
  question: "What is my leave balance?", hideAmounts: false };

describe("registry", () => {
  it("gets, lists and refuses duplicates", () => {
    const { p } = spy();
    const reg = createRegistry([p]);
    expect(reg.get("demo-model")).toBe(p);
    expect(reg.get("x")).toBeUndefined();
    expect(reg.list()).toEqual([info]);
    expect(() => createRegistry([p, p])).toThrow();
  });
});

describe("runGuarded stops", () => {
  const cases: [string, string, Partial<typeof base>, boolean, string][] = [
    ["switched-off", "switched-off", {}, false, "demo-model"],
    ["empty", "empty", { question: "   " }, true, "demo-model"],
    ["too-long", "too-long",
      { question: "a".repeat(MAX_QUESTION_LENGTH + 1) }, true, "demo-model"],
    ["unknown-provider", "unknown-provider", {}, true, "nope"],
  ];
  for (const [name, code, over, enabled, pid] of cases) {
    it(name, async () => {
      const { p, seen } = spy();
      const { deps, audits } = mk(p, enabled, pid);
      const r = await runGuarded(deps, { ...base, ...over });
      expect(r.path).toEqual({ kind: "guard", code });
      expect(seen.length).toBe(0);
      expect(audits.length).toBe(1);
      expect(audits[0]!.guardCode).toBe(code);
      expect(r.provider.label.ar).toBe("المساعد");
    });
  }
  it("a throwing provider is provider-failed, no leak", async () => {
    const p: AiProvider = { info,
      answer: () => { throw new Error("secret"); } };
    const { deps, audits } = mk(p);
    const r = await runGuarded(deps, base);
    expect(r.path).toEqual({ kind: "guard", code: "provider-failed" });
    expect(JSON.stringify([r, audits])).not.toContain("secret");
    expect(audits.length).toBe(1);
    const q: AiProvider = { info,
      answer: () => Promise.reject(new Error("x")) };
    const r2 = await runGuarded(mk(q).deps, base);
    expect(r2.path).toEqual({ kind: "guard", code: "provider-failed" });
    expect(r2.provider.id).toBe("demo-model");
  });
});

describe("runGuarded pipeline", () => {
  it("passes the redacted prompt only", async () => {
    const { p, seen } = spy();
    const { deps } = mk(p);
    const r = await runGuarded(deps, { ...base,
      question: "mail me at ali@corp.ae about 3 days" });
    expect(seen[0]!.prompt).toBe("mail me at [email] about 3 days");
    expect(JSON.stringify(seen)).not.toContain("ali@corp.ae");
    expect(r.guard.redactions.email).toBe(1);
    expect(r.guard.redactionTotal).toBe(1);
    expect(r.provider).toEqual(info);
  });
  it("the IT seat is always hideAmounts", async () => {
    const { p, seen } = spy();
    await runGuarded(mk(p).deps, { ...base, seat: "it" });
    expect(seen[0]!.hideAmounts).toBe(true);
  });
  it("denied passes through", async () => {
    const a: ProviderAnswer = { ...okAnswer,
      path: { kind: "denied", ruleId: "r9", why: "seat" } };
    const r = await runGuarded(mk(spy(a).p).deps, base);
    expect(r.path).toEqual(a.path);
  });
  const hostile: ProviderAnswer = { path: { kind: "rules", ruleId: "r2",
    score: 1, scope: "company" },
  lines: [{ kind: "money", label: "Net pay", fils: 1250000n },
    { kind: "text", text: "Paid 12,500.00 to AE070331234567890123456" },
    { kind: "text", text: "Write to hr@corp.ae" }],
  records: [{ label: "Slip for ali@corp.ae", href: "/x",
    detail: "AED 9,000" }],
  steps: ["Total was 40,000 dirhams"], nearest: [] };
  for (const [name, seat, hide] of [["it", "it", false],
    ["hideAmounts", "hr", true]] as const) {
    it(`hostile provider, ${name}`, async () => {
      const { deps, audits } = mk(spy(hostile).p);
      const r = await runGuarded(deps, { ...base, seat, hideAmounts: hide });
      const all = JSON.stringify(r, (_k, v) => typeof v === "bigint"
        ? "BIG" : v);
      expect(all).not.toContain("12,500");
      expect(all).not.toContain("9,000");
      expect(all).not.toContain("40,000");
      expect(all).not.toContain("AE07");
      expect(all).not.toContain("@corp.ae");
      expect(r.lines.every((l) => l.kind === "text")).toBe(true);
      expect(r.lines[0]).toEqual({ kind: "text",
        text: `Net pay: ${MONEY_MASK}` });
      expect(r.guard.masked).toBe(true);
      expect(r.guard.payBlocked).toBe(seat === "it");
      expect(r.guard.redactionTotal).toBe(3);
      expect(audits[0]!.masked).toBe(true);
    });
  }
  it("money passes for a seat that may see it, ids still go", async () => {
    const { deps } = mk(spy(hostile).p);
    const r = await runGuarded(deps, { ...base, seat: "hr" });
    expect(r.lines[0]).toEqual({ kind: "money", label: "Net pay",
      fils: 1250000n });
    expect(r.guard.masked).toBe(false);
    expect(r.guard.payBlocked).toBe(false);
    expect(JSON.stringify(r.lines, (_k, v) => typeof v === "bigint"
      ? "B" : v)).not.toContain("hr@corp.ae");
  });
  it("audit record never holds the question", async () => {
    const { deps, audits } = mk(spy().p);
    const question = "tell me about zebra salary for ali@corp.ae";
    const r = await runGuarded(deps, { ...base, question });
    const s = JSON.stringify([audits, auditRecordOf(r, "2026-03-01")]);
    for (const w of ["zebra", "salary", "tell", "ali", "corp"]) {
      expect(s).not.toContain(w);
    }
    expect(audits[0]).toMatchObject({ requestId: "q1", providerId:
      "demo-model", path: "rules", ruleId: "r1", guardCode: null,
    redactions: 1, on: "2026-03-01" });
  });
});
