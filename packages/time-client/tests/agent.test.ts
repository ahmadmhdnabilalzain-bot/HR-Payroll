import { describe, expect, it } from "vitest";
import {
  AGENT_OFF,
  AGENT_PROTOCOL_VERSION,
  answerHello,
  batchMinutes,
  checkBatch,
  consentTokenFor,
  dayEvidence,
  indicatorRequired,
  mayCapture,
  minuteIso,
  NEVER_CAPTURED,
  pauseStatus,
  purgePreview,
  resumeStatus,
  retentionKeepFrom,
  retentionStatus,
  simulateBatch,
  simulateSpan,
  stepAgent,
  tokenStatus,
  workingDaysBefore,
  type AgentMessage,
  type BatchTerms,
  type ConsentRow,
} from "../src/agent";

const caps = { activeTime: true, categories: false, screenshots: false,
  keystrokes: false, pageContents: false, windowTitles: false,
  webAddresses: false } as const;
const granted: ConsentRow = { employeeId: "emp-1", noticeVersion: 2,
  decision: "granted", at: "2026-10-27T05:00:00.000Z" };
const hello = (o: object = {}) => ({ type: "hello" as const,
  protocol: AGENT_PROTOCOL_VERSION, agentId: "a1", platform: "demo" as const,
  capabilities: caps, ...o });
const terms = { latest: granted, noticeVersion: 2, categories: false,
  retentionDays: 30 };

describe("handshake and consent token", () => {
  it("welcomes with a stable token", () => {
    const w = answerHello(hello(), terms);
    expect(w.type).toBe("welcome");
    const t = consentTokenFor(granted);
    expect(w.type === "welcome" && w.token).toEqual(t);
    expect(consentTokenFor(granted)?.tokenId).toBe(t?.tokenId);
  });
  it("refuses an unknown protocol version first", () => {
    expect(answerHello(hello({ protocol: 9 }), terms)).toEqual(
      { type: "refuse", code: "PROTOCOL_VERSION_UNSUPPORTED" });
  });
  it("refuses any forbidden capability, before consent", () => {
    for (const k of NEVER_CAPTURED) {
      const m = hello({ capabilities: { ...caps, [k]: true } });
      expect(answerHello(m, { ...terms, latest: null })).toEqual(
        { type: "refuse", code: "FORBIDDEN_CAPABILITY" });
    }
  });
  it("refuses without a grant for the current notice", () => {
    const no = { type: "refuse", code: "CONSENT_REQUIRED" };
    expect(answerHello(hello(), { ...terms, latest: null })).toEqual(no);
    expect(answerHello(hello(), { ...terms, noticeVersion: 3 }))
      .toEqual(no);
    expect(answerHello(hello(), { ...terms, latest: { ...granted,
      decision: "withdrawn" } })).toEqual(no);
  });
  it("a token goes stale when the notice or decision changes", () => {
    const t = consentTokenFor(granted)!;
    expect(tokenStatus(t, granted, 2)).toBe("ok");
    expect(tokenStatus(t, granted, 3)).toBe("CONSENT_TOKEN_STALE");
    expect(tokenStatus(t, { ...granted, at: "2026-10-28T05:00:00.000Z" },
      2)).toBe("CONSENT_TOKEN_STALE");
    expect(tokenStatus(t, null, 2)).toBe("CONSENT_REQUIRED");
  });
});

const record = { id: "att-1", clockIn: minuteIso("2026-10-27", 540),
  clockOut: null, boundMinutes: 960 };
const bt = (o: Partial<BatchTerms> = {}): BatchTerms => ({ ...terms,
  record, pauses: [], stored: new Set(), ...o });
const batch = (minutes: { at: string; active: boolean;
  category: string | null }[]): Extract<AgentMessage,
  { type: "minutes" }> => ({ type: "minutes", batchId: "b1",
  tokenId: consentTokenFor(granted)!.tokenId, attendanceId: "att-1",
  minutes });
const at = (m: number) => ({ at: minuteIso("2026-10-27", m), active: true,
  category: null });

describe("minute batches", () => {
  it("accepts and counts duplicates", () => {
    const b = batch([at(540), at(541)]);
    expect(checkBatch(b, bt())).toEqual({ ok: true, accepted: 2,
      duplicates: 0 });
    expect(checkBatch(b, bt({ stored: new Set([at(540).at]) })))
      .toEqual({ ok: true, accepted: 1, duplicates: 1 });
  });
  it("refuses shape faults with the index", () => {
    expect(checkBatch(batch([]), bt())).toMatchObject(
      { code: "BATCH_EMPTY" });
    expect(checkBatch(batch([at(541), at(540)]), bt())).toMatchObject(
      { code: "BATCH_NOT_IN_ORDER", index: 1 });
    expect(checkBatch(batch([at(540), at(540)]), bt())).toMatchObject(
      { code: "BATCH_DUPLICATE_MINUTE", index: 1 });
    expect(checkBatch(batch([{ ...at(540), at: "2026-10-27T05:00:30Z" }]),
      bt())).toMatchObject({ code: "MINUTE_NOT_WHOLE" });
    expect(checkBatch(batch([{ ...at(540), category: "news" }]), bt()))
      .toMatchObject({ code: "CATEGORY_NOT_COLLECTED" });
    const many = Array.from({ length: 241 }, (_, i) => at(540 + i));
    expect(checkBatch(batch(many), bt())).toMatchObject(
      { code: "BATCH_TOO_LARGE" });
  });
  it("refuses minutes outside the record or inside a pause", () => {
    expect(checkBatch(batch([at(539)]), bt())).toMatchObject(
      { code: "SAMPLE_OUTSIDE_CLOCKED_TIME", index: 0 });
    const pauses = [{ start: at(545).at, end: null }];
    expect(checkBatch(batch([at(544), at(545)]), bt({ pauses })))
      .toMatchObject({ code: "TRACKING_PAUSED", index: 1 });
    expect(checkBatch(batch([at(540)]), bt({ record: null })))
      .toMatchObject({ code: "NOT_REMOTE_RECORD" });
    expect(checkBatch(batch([at(540)]), bt({ latest: null })))
      .toMatchObject({ code: "CONSENT_REQUIRED" });
  });
});

describe("agent phases", () => {
  it("handshake, run, pause, resume, stop", () => {
    let s = stepAgent(AGENT_OFF, { type: "start" });
    expect(s.phase).toBe("handshake");
    expect(indicatorRequired(s)).toBe(true);
    s = stepAgent(s, { type: "reply", message: answerHello(hello(), terms) });
    expect(mayCapture(s)).toBe(true);
    s = stepAgent(stepAgent(s, { type: "sent" }), { type: "pause" });
    expect(s.phase).toBe("paused");
    expect(mayCapture(s)).toBe(false);
    expect(indicatorRequired(s)).toBe(true);
    s = stepAgent(s, { type: "resume" });
    expect(s.batchesSent).toBe(1);
    expect(stepAgent(s, { type: "stop" })).toEqual(AGENT_OFF);
  });
  it("a withdrawal refuses and hides nothing it ran", () => {
    const s = stepAgent(AGENT_OFF, { type: "consent-withdrawn" });
    expect(s.refusal).toBe("CONSENT_REQUIRED");
    expect(indicatorRequired(s)).toBe(false);
  });
  it("pause needs a listed reason; resume needs a pause", () => {
    expect(pauseStatus(false, "break")).toBe("ok");
    expect(pauseStatus(false, "lunch with Sam")).toBe(
      "PAUSE_REASON_REQUIRED");
    expect(pauseStatus(true, "break")).toBe("ALREADY_PAUSED");
    expect(resumeStatus(false)).toBe("NOT_PAUSED");
  });
});

describe("retention", () => {
  it("keeps from as-of less the days, in range only", () => {
    expect(retentionKeepFrom("2026-10-27", 3)).toBe("2026-10-24");
    expect(retentionStatus(0)).toBe("RETENTION_OUT_OF_RANGE");
    expect(retentionStatus(3651)).toBe("RETENTION_OUT_OF_RANGE");
    expect(retentionStatus(30)).toBe("ok");
    const days = ["2026-10-20", "2026-10-24", "2026-10-26"]
      .map((date) => ({ date }));
    expect(purgePreview(days, "2026-10-24")).toEqual([{
      date: "2026-10-20" }]);
  });
});

describe("evidence and the simulator", () => {
  it("the simulator is deterministic and leaves pauses empty", () => {
    const a = simulateBatch("emp-1|2026-10-27|540", 540, 60,
      [{ from: 560, to: 570 }]);
    expect(a).toEqual(simulateBatch("emp-1|2026-10-27|540", 540, 60,
      [{ from: 560, to: 570 }]));
    expect(a.bits.slice(20, 30)).toBe("-".repeat(10));
    expect(a.bits).toMatch(/^[01-]{60}$/);
    expect(batchMinutes("2026-10-27", a)).toHaveLength(50);
  });
  it("totals add up to the clocked minutes on a closed day", () => {
    const pauses = [{ from: 780, to: 825 }];
    const batches = simulateSpan("x", 540, 1050, pauses, 60);
    const e = dayEvidence({ date: "2026-10-26", clockIn: 540,
      clockOut: 1050, nowMinute: null, boundMinutes: 960, batches,
      pauses });
    expect(e.activeMinutes + e.idleMinutes + e.pausedMinutes).toBe(510);
    expect(e.pausedMinutes).toBe(45);
    expect(e.gapMinutes).toBe(0);
    expect(e.flags).toEqual([]);
    expect(e.hours[0]?.hour).toBe("09");
  });
  it("flags a missing departure, a gap, idle and a long pause", () => {
    const pauses = [{ from: 600, to: 700 }];
    const batches = simulateSpan("y", 540, 900, pauses, 60, 0.6);
    const e = dayEvidence({ date: "2026-10-22", clockIn: 540,
      clockOut: null, nowMinute: null, boundMinutes: 960, batches,
      pauses });
    expect(e.clockedMinutes).toBe(960);
    expect(e.flags).toEqual(["no-clock-out", "hours-differ",
      "mostly-idle", "long-pause"]);
  });
  it("working days skip the weekend, oldest first", () => {
    expect(workingDaysBefore("2026-10-27", 5)).toEqual(["2026-10-20",
      "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-26"]);
  });
  it("minuteIso is Dubai time as UTC", () => {
    expect(minuteIso("2026-10-27", 540)).toBe("2026-10-27T05:00:00.000Z");
  });
});
