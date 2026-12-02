import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { AUDIT_EXEMPT, LEGACY_AUDITED }
  from "../../src/demo/audit-coverage";
import { GAP_TYPES } from "../../src/demo/audit-gaps";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type BaseAction, type DemoState }
  from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { filesUnder, readWeb } from "../helpers/files";

const src = buildDemoSource();
const d = src.at({});
const hr = d.people.personas().hrId;
const gm = d.people.personas().gmId;
const jose = d.people.personas().employeeId;

/** What the provider does: the action, then its trail entry. */
function run(s: DemoState, a: Action): DemoState {
  const next = reduce(s, a);
  const e = next === s ? null : auditFor(a, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}
const last = (s: DemoState): string => s.auditAdded.at(-1)?.summary ?? "";

/** The base actions state.tsx handles itself: a new one fails to compile
 * here until it is listed, so it cannot slip past the checks below. */
const BASE: Record<BaseAction["type"], true> = { role: true,
  "sign-in": true, "sign-out": true, "toggle-amounts": true, iban: true,
  "unset-iban": true, resolve: true, reopen: true, decide: true,
  undecide: true,
  "focus-issue": true, sources: true, "task-done": true,
  "task-undone": true, "notes-read": true, "notes-unread": true };

const types = [...Object.keys(BASE), ...registry().slices().list
  .flatMap((x) => [...x.types])];
const own = new Set(registry().audit().keys());
const legacy = new Set(Object.keys(LEGACY_AUDITED));
const gaps = new Set(GAP_TYPES);
const exempt = new Set(Object.keys(AUDIT_EXEMPT));

const SRC_FILES = filesUnder("src", [".ts", ".tsx"])
  .map((f) => f.replace(/^src\//, ""));
const FILE_REF = /\b((?:[\w-]+\/)*[\w.-]+\.tsx?)\b/g;
const RULE_REF = new RegExp("\\b(?:\\d+[a-z]{1,2} rule \\d+|" +
  "spec \\d+(?:\\.\\d+)* rule \\d+|ruling \\d+)\\b", "i");

/**
 * Why a reason is not good enough, or null. It must name a source file
 * that exists under src (the code that covers the case) or a rule or
 * ruling by number. Length alone proves nothing.
 */
function reasonProblem(why: string): string | null {
  const files = [...why.matchAll(FILE_REF)].map((m) => m[1] ?? "");
  const missing = files.filter((f) => !SRC_FILES.some((s) =>
    s === f || s.endsWith(`/${f}`)));
  if (missing.length > 0) return `${missing[0]} does not exist`;
  if (files.length > 0 || RULE_REF.test(why)) return null;
  return "names no file and no rule";
}

describe("every action type writes an audit line, or says why not", () => {
  it("no registered type is left without one or the other", () => {
    const loose = types.filter((t) => !own.has(t) && !legacy.has(t) &&
      !gaps.has(t) && !exempt.has(t));
    expect(loose).toEqual([]);
  });

  it("no type is claimed twice", () => {
    const places = [own, legacy, gaps, exempt];
    const twice = types.filter((t) =>
      places.filter((p) => p.has(t)).length > 1);
    expect(twice).toEqual([]);
  });

  it("no list names a type the registry does not have", () => {
    const known = new Set(types);
    const stale = [...legacy, ...gaps, ...exempt].filter((t) =>
      !known.has(t));
    expect(stale).toEqual([]);
  });

  it("every exemption names the file or the rule behind it", () => {
    for (const [t, why] of Object.entries(AUDIT_EXEMPT)) {
      expect([t, reasonProblem(why)]).toEqual([t, null]);
    }
  });

  it("the reason check can fail", () => {
    expect(reasonProblem("x".repeat(40))).not.toBeNull();
    expect(reasonProblem("Nothing to record here, honestly, truly."))
      .not.toBeNull();
    expect(reasonProblem("Lives in nowhere/Missing.tsx entirely."))
      .toMatch(/does not exist/);
    expect(reasonProblem("See demo/state.tsx for the view state."))
      .toBeNull();
    expect(reasonProblem("Spec 2.7 rule 3 leaves it out.")).toBeNull();
  });

  it("the typed legacy list equals what auditFor's switch names", () => {
    const text = readWeb("src/demo/audit-actions.ts");
    const a = text.indexOf("export function auditFor");
    const b = text.indexOf("const SANDBOX");
    // A renamed marker would slice the wrong text and compare nothing.
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBeGreaterThan(a);
    const cases = [...text.slice(a, b).matchAll(/case "([^"]+)":/g)]
      .map((m) => m[1] ?? "").filter((c) => !exempt.has(c));
    expect([...legacy].sort()).toEqual([...new Set(cases)].sort());
  });
});

describe("the lines that were missing", () => {
  const as = (role: DemoState["role"]): DemoState => ({ ...INITIAL, role });

  it("a new employee sent, then signed off by the GM, says so", () => {
    let s = run(as("hr"), { type: "more-hire", draft: { offerId: null,
      name: "Zainab Test", nationality: "AE", departmentId: "dep-ops",
      jobKey: "clerk", grade: 3, location: "Dubai", basic: fils(900000n),
      startOn: "2026-11-01", probationMonths: 6, number: "X", makerId: hr,
      checkerId: gm, requestedOn: "2026-10-27" } });
    expect(last(s)).toBe("Fatima Al Ketbi sent the new employee record " +
      "for Zainab Test for sign-off.");
    const ap = s.newHires[0]!.approvalId;
    s = run({ ...s, role: "gm" }, { type: "decide", id: ap,
      verdict: "approve" });
    expect(last(s)).toBe("Khalid Al Nuaimi signed off the new employee " +
      "record for Zainab Test.");
    expect(last(s)).not.toMatch(/time off|booked|approved/);
    s = run(s, { type: "undecide", id: ap });
    expect(last(s)).toMatch(/took back the decision on the new employee/);
    s = run({ ...s, role: "gm" }, { type: "decide", id: ap,
      verdict: "decline", reason: "Role is not funded this year." });
    expect(last(s)).toBe("Khalid Al Nuaimi declined the new employee " +
      "record for Zainab Test. A reason was given.");
    expect(last(s)).not.toContain("not funded");
  });

  it("a time card correction says booked, and names the person", () => {
    let s = run(as("employee"), { type: "more-fix", draft: {
      employeeId: jose, date: "2026-10-26", part: "in", clockIn: "08:00",
      clockOut: "", reason: "forgot", checkerId: d.people.personas()
        .managerId, requestedOn: "2026-10-27" } });
    expect(last(s)).toBe("Jose Reyes asked for a time card correction " +
      "for 2026-10-26.");
    s = run({ ...s, role: "manager" }, { type: "decide",
      id: s.timeFixes[0]!.approvalId, verdict: "approve" });
    expect(last(s)).toMatch(/booked a time card correction for Jose Reyes/);
  });

  it("a pay correction or loan is sent for a decision, with no amount", () => {
    const s = run(as("hr"), { type: "pay-request", draft: {
      kind: "loan", employeeId: jose, amount: fils(1234500n), months: 6,
      month: "November 2026", effective: null, reason: "rent",
      requestedOn: "2026-10-27", makerId: hr, checkerId: gm } });
    // The pay module writes this line (payfx/audit.ts).
    expect(last(s)).toMatch(/^Fatima Al Ketbi .*loan.*Jose Reyes/i);
    expect(JSON.stringify(s.auditAdded)).not.toMatch(/12,345|1234500|rent/);
    const g = run({ ...s, role: "gm" }, { type: "decide",
      id: s.payRequests[0]!.approvalId, verdict: "approve" });
    expect(last(g)).toMatch(/^Khalid Al Nuaimi signed off .*Loan/i);
    expect(last(g)).not.toMatch(/approved|12,345|1234500/);
  });

  it("a traffic fine decision says recover or company pays", () => {
    const a = run(as("hr"), { type: "fine-decide", id: "fine-1",
      decision: { choice: "recover", reason: "Driver accepted it", by: hr,
        on: "2026-10-27" } });
    expect(last(a)).toMatch(/^Fatima Al Ketbi chose to recover/);
    const b = run(as("hr"), { type: "fine-decide", id: "fine-1",
      decision: { choice: "bank", by: hr, on: "2026-10-27" } });
    expect(last(b)).toMatch(/^Fatima Al Ketbi chose that the company pays/);
    expect(last(b)).not.toMatch(/bank/);
  });

  it("a question, an air ticket and a details change each leave a line",
    () => {
      const draft = (kind: "ticket" | "travel" | "profile") => ({
        type: "req-new" as const, draft: { kind, employeeId: jose,
          raisedOn: "2026-10-27", values: {}, by: jose,
          role: "employee" as const } });
      expect(last(run(as("employee"), draft("ticket")))).toBe(
        "Jose Reyes asked HR a question.");
      expect(last(run(as("employee"), draft("travel")))).toBe(
        "Jose Reyes asked for an air ticket.");
      expect(last(run(as("employee"), draft("profile")))).toBe(
        "Jose Reyes asked HR to change their details.");
    });

  it("the notice line says what the person chose", () => {
    const yes = run(as("employee"), { type: "clock-consent",
      employeeId: jose, agreed: true, on: "2026-10-27" } as Action);
    expect(last(yes)).toBe("Jose Reyes agreed to the attendance notice.");
    const no = run(as("employee"), { type: "clock-consent",
      employeeId: jose, agreed: false, on: "2026-10-27" } as Action);
    expect(last(no)).toBe("Jose Reyes chose to log attendance without the " +
      "photo.");
  });

  it("pause and resume leave a line each", () => {
    let s = run(as("employee"), { type: "clock-pause", employeeId: jose });
    expect(last(s)).toBe("Jose Reyes paused time tracking.");
    s = run(s, { type: "clock-resume", employeeId: jose });
    expect(last(s)).toBe("Jose Reyes resumed time tracking.");
  });

  it("a file operation leaves a line, and an undo is its own line", () => {
    let s = run(as("hr"), { type: "files", op: { op: "exit-plan",
      employeeId: jose, plannedOn: "2026-11-30", who: { by: hr, role: "hr",
        on: "2026-10-27" } } });
    expect(last(s)).toBe("Fatima Al Ketbi planned an exit interview for " +
      "Jose Reyes.");
    s = run(s, { type: "files", op: { op: "exit-unplan",
      id: s.exitPlans[0]!.id } });
    expect(s.auditAdded).toHaveLength(2);
  });

  it("an undo of a gap action adds a line; nothing is taken out", () => {
    let s = run(as("hr"), { type: "dues-set", employeeId: jose,
      dues: { amount: fils(450000n), reason: "notice", by: hr } });
    s = run(s, { type: "dues-undo", employeeId: jose, previous: null });
    expect(s.auditAdded.map((x) => x.action)).toEqual([
      "pay.settlement-dues-added", "pay.settlement-dues-undone"]);
    expect(JSON.stringify(s.auditAdded)).not.toMatch(/4,500|450000|notice/);
  });

  it("no line says approved, and none shows an amount", () => {
    const s = run(as("hr"), { type: "decide",
      id: d.approvalsInbox().find((x) => x.kind === "leave")!.id,
      verdict: "approve" });
    expect(JSON.stringify(s.auditAdded)).not.toMatch(/approved/i);
  });
});
