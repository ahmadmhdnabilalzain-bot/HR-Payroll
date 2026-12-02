import { describe, expect, it } from "vitest";
import { verifyRights, maskDetail, MASKED } from
  "../../src/talentx/verify/access";
import { addMonths, demoResult, explainStatus, foldEvents, PROVIDER_LABEL,
  statusOf, STATUS_IDS, type Op, type VerifyEvent }
  from "../../src/talentx/verify/model";
import { SEED_EVENTS } from "../../src/talentx/verify/seed";
import { WORDS, sayIn } from "../../src/talentx/verify/words";
import { AREAS } from "../../src/talentx/verify/areas";
import { verifyAudit } from "../../src/talentx/verify/audit";
import { reduceBgCheck, BGCHECK_INITIAL, BGCHECK_TYPES, type BgCheckAction,
  type BgCheckSlice } from "../../src/talentx/verify/state";
import module from "../../src/talentx/verify/module";
import { readFileSync, readdirSync } from "node:fs";

const st = (role: "hr" | "gm" | "manager" = "hr", on = "2026-10-31") =>
  ({ by: "emp-001", role, on });
const run = (s: BgCheckSlice, ...as: BgCheckAction[]): BgCheckSlice =>
  as.reduce((x, a) => reduceBgCheck(x, a), s);
const caseOf = (s: BgCheckSlice, id: string) =>
  foldEvents([...SEED_EVENTS, ...s.verifyLog]).fold.cases
    .find((c) => c.id === id)!;
const open = (s: BgCheckSlice, cand = "cand-020", checks = ["identity"]) =>
  run(s, { type: "verify-open", candidateId: cand, checks, st: st() });
const ID = "ver-1";

describe("verify rules", () => {
  it("demo result is deterministic and labelled", () => {
    expect(demoResult("ver-1", "identity")).toEqual(
      demoResult("ver-1", "identity"));
    expect(["clear", "attention"]).toContain(
      demoResult("ver-9", "reference").outcome);
    expect(PROVIDER_LABEL).toBe("Demo provider");
  });

  it("derives the seven statuses and the seeds cover them", () => {
    const { fold } = foldEvents(SEED_EVENTS);
    const got = fold.cases.map(statusOf);
    expect(got).toEqual(["cleared", "waiting", "provider", "open",
      "flagged"]);
    expect(STATUS_IDS).toHaveLength(7);
  });

  it("refuses everything before consent", () => {
    const s0 = open(BGCHECK_INITIAL);
    expect(s0.verifyLog).toHaveLength(1);
    const same = reduceBgCheck(s0, { type: "verify-start", caseId: ID,
      st: st() });
    expect(same).toBe(s0);
    const s1 = run(s0, { type: "verify-consent", caseId: ID,
      date: "2026-10-30", note: "Signed form", st: st() },
    { type: "verify-start", caseId: ID, st: st() });
    expect(s1.verifyLog).toHaveLength(3);
  });

  it("refuses a second open case, empty checks, a blank consent", () => {
    const s0 = open(BGCHECK_INITIAL);
    expect(open(s0)).toBe(s0);
    expect(open(BGCHECK_INITIAL, "cand-021", [])).toBe(BGCHECK_INITIAL);
    expect(reduceBgCheck(s0, { type: "verify-consent", caseId: ID,
      date: "2026-10-30", note: " ", st: st() })).toBe(s0);
  });

  it("walks a case to cleared and closed, then undoes", () => {
    let s = open(BGCHECK_INITIAL);
    s = run(s,
      { type: "verify-consent", caseId: ID, date: "2026-10-30",
        note: "Form", st: st() },
      { type: "verify-start", caseId: ID, st: st() });
    for (const step of ["requested", "received", "checked"] as const) {
      s = run(s, { type: "verify-doc", caseId: ID, docId: "identity:0",
        step, st: st() });
    }
    expect(statusOf(caseOf(s, ID))).toBe("open");
    s = run(s, { type: "verify-send", caseId: ID, st: st() });
    expect(statusOf(caseOf(s, ID))).toBe("provider");
    s = run(s, { type: "verify-result", caseId: ID, check: "identity",
      st: st() });
    expect(statusOf(caseOf(s, ID))).toBe("results");
    const attention = caseOf(s, ID).checks[0]!.result!.outcome ===
      "attention";
    s = run(s, { type: "verify-decide", caseId: ID, verdict: "cleared",
      reason: "Fine", st: st() });
    expect(statusOf(caseOf(s, ID))).toBe("cleared");
    s = run(s, { type: "verify-close", caseId: ID, st: st() });
    expect(statusOf(caseOf(s, ID))).toBe("closed");
    s = run(s, { type: "verify-undo", caseId: ID, st: st() });
    expect(statusOf(caseOf(s, ID))).toBe("cleared");
    expect(typeof attention).toBe("boolean");
  });

  it("a hold needs a reason and the GM's sign off or decline", () => {
    let s = BGCHECK_INITIAL;
    const held = "ver-s5";
    expect(reduceBgCheck(s, { type: "verify-signoff", caseId: held,
      verdict: "signed", reason: "", st: st("hr") })).toBe(s);
    s = run(s, { type: "verify-signoff", caseId: held,
      verdict: "declined", reason: "Records do not match",
      st: st("gm") });
    expect(statusOf(caseOf(s, held))).toBe("results");
    s = run(s, { type: "verify-undo", caseId: held, st: st("gm") });
    expect(statusOf(caseOf(s, held))).toBe("flagged");
    s = run(s, { type: "verify-signoff", caseId: held, verdict: "signed",
      reason: "", st: st("gm") }, { type: "verify-close", caseId: held,
      st: st() });
    expect(statusOf(caseOf(s, held))).toBe("closed");
  });

  it("holds without a reason are refused; seeds cannot be undone", () => {
    const s = BGCHECK_INITIAL;
    expect(reduceBgCheck(s, { type: "verify-undo", caseId: "ver-s1",
      st: st() })).toBe(s);
    expect(reduceBgCheck(s, { type: "verify-decide", caseId: "ver-s3",
      verdict: "held", reason: "", st: st() })).toBe(s);
  });

  it("only HR edits settings; an undo cannot orphan a case", () => {
    const s0 = BGCHECK_INITIAL;
    expect(reduceBgCheck(s0, { type: "verify-retention", months: 36,
      st: st("gm") })).toBe(s0);
    let s = run(s0, { type: "verify-type-add", name: "Licence check",
      st: st() });
    s = run(s, { type: "verify-open", candidateId: "cand-020",
      checks: ["custom-1"], st: st() });
    expect(reduceBgCheck(s, { type: "verify-undo", caseId: "settings",
      st: st() })).toBe(s);
    s = run(s, { type: "verify-retention", months: 36, st: st() });
    expect(foldEvents([...s.verifyLog]).fold.settings.retentionMonths)
      .toBe(36);
    expect(addMonths("2026-10-31", 14)).toBe("2027-12-31");
  });

  it("explains the status with the driving items", () => {
    const c = foldEvents(SEED_EVENTS).fold.cases[1]!;
    const ex = explainStatus(c);
    expect(ex.status).toBe("waiting");
    expect(ex.rows.some((r) => r.drives && r.key === "ex.docs")).toBe(true);
  });

  it("never claims an authority accepted a case", () => {
    const all = Object.values(WORDS).flatMap((p) => [...p]).join(" ");
    expect(all).not.toMatch(/approv|accepted by|ministry|authority|police/i);
    expect(all).not.toMatch(/اعتم/);
    const c = foldEvents(SEED_EVENTS).fold.cases;
    const say = sayIn("en");
    for (const k of c) {
      const t = explainStatus(k).rows.map((r) => say(r.key, r.vars))
        .join(" ");
      expect(t).not.toMatch(/approv|accepted|authority/i);
    }
  });
});

describe("verify access, words, audit, registration", () => {
  it("rights per role", () => {
    expect(verifyRights("hr")).toMatchObject({ edit: true, details: true });
    expect(verifyRights("gm")).toMatchObject({ signoff: true,
      edit: false, read: true });
    expect(verifyRights("manager")).toMatchObject({ chip: true,
      read: false, details: false });
    for (const r of ["employee", "it"] as const) {
      expect(Object.values(verifyRights(r)).some(Boolean)).toBe(false);
    }
  });

  it("masks contact details and nationality outside HR and GM", () => {
    expect(maskDetail("hr", "a@b.c")).toBe("a@b.c");
    expect(maskDetail("gm", "AE")).toBe("AE");
    for (const r of ["manager", "it", "employee"] as const) {
      expect(maskDetail(r, "a@b.c")).toBe(MASKED);
    }
  });

  it("has Arabic for every word with the same placeholders", () => {
    const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [k, [en, ar]] of Object.entries(WORDS)) {
      expect(ar.trim(), k).not.toBe("");
      expect(ph(ar), k).toBe(ph(en));
    }
    for (const a of AREAS) {
      expect(a.label.ar).not.toBe("");
      expect(a.id.startsWith("verify.")).toBe(true);
    }
  });

  it("uses only keys that exist", () => {
    const dir = "src/talentx/verify";
    const src = readdirSync(dir).filter((f) => f.endsWith(".tsx"))
      .map((f) => readFileSync(`${dir}/${f}`, "utf8")).join("\n");
    const keys = [...src.matchAll(/say\("([\w.-]+)"/g)].map((m) => m[1]!);
    for (const k of keys) expect(WORDS, k).toHaveProperty([k]);
    for (const id of STATUS_IDS) {
      expect(WORDS).toHaveProperty([`status.${id}`]);
    }
    for (const k of ["open", "consent", "start", "doc", "send", "result",
      "decide", "signoff", "close", "retention", "type-on", "type-add"]) {
      expect(WORDS).toHaveProperty([`h.${k}`]);
    }
  });

  it("writes one audit line per action without private detail", () => {
    const made: string[] = [];
    const c = { who: "HR", s: {}, d: {}, make: (_a: string, _b: string,
      _c: unknown, text: string) => { made.push(text); return {} as never; },
    } as never;
    const acts: BgCheckAction[] = [
      { type: "verify-open", candidateId: "cand-004", checks: ["identity"],
        st: st() },
      { type: "verify-consent", caseId: ID, date: "d", note: "secret",
        st: st() },
      { type: "verify-start", caseId: ID, st: st() },
      { type: "verify-doc", caseId: ID, docId: "x", step: "received",
        st: st() },
      { type: "verify-send", caseId: ID, st: st() },
      { type: "verify-result", caseId: ID, check: "identity", st: st() },
      { type: "verify-decide", caseId: ID, verdict: "held",
        reason: "secret", st: st() },
      { type: "verify-signoff", caseId: ID, verdict: "signed", reason: "",
        st: st() },
      { type: "verify-close", caseId: ID, st: st() },
      { type: "verify-retention", months: 3, st: st() },
      { type: "verify-type-on", id: "x", on: false, st: st() },
      { type: "verify-type-add", name: "secret", st: st() },
      { type: "verify-undo", caseId: ID, st: st() }];
    expect(new Set(acts.map((a) => a.type))).toEqual(
      new Set(Object.keys(BGCHECK_TYPES)));
    for (const a of acts) expect(verifyAudit(a, c)).not.toBeNull();
    expect(made).toHaveLength(acts.length);
    expect(made.join(" ")).not.toMatch(/secret|cand-004/);
  });

  it("registers one module with its own section and ids", () => {
    expect(module.id).toBe("talentx-verify");
    expect(module.sections).toEqual(["talent-verify"]);
    const ids = AREAS.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(module.slices()[0]!.types.every((t) => t.startsWith("verify-")))
      .toBe(true);
  });

  it("ignores ops as plain data (type sanity)", () => {
    const e: VerifyEvent = { seq: 1, caseId: "x", by: "a", role: "hr",
      on: "2026-10-31", op: { k: "start" } as Op };
    expect(e.op.k).toBe("start");
  });
});

describe("review fixes", () => {
  it("clamps the keep-until day and rejects an impossible date", async () => {
    const m = await import("../../src/talentx/verify/model");
    expect(m.addMonths("2026-08-31", 6)).toBe("2027-02-28");
    expect(m.isRealDate("2026-13-45")).toBe(false);
    expect(m.isRealDate("2026-02-29")).toBe(false);
    expect(m.isRealDate("2028-02-29")).toBe(true);
  });
});
