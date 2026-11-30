import {
  AGENT_PROTOCOL_VERSION,
  answerHello,
  batchMinutes,
  BATCH_TARGET_MINUTES,
  checkBatch,
  minuteIso,
  simulateBatch,
  simulateSpan,
  stepAgent,
  workingDaysBefore,
  type ConsentRow,
  type PauseReason,
} from "@payroll/time-client/agent";
import type {
  WfhAgentState,
  WfhDayRecord,
  WfhPause,
} from "./state";

/**
 * The Demo agent: it speaks the shared protocol (hello, welcome or
 * refuse, minute batches checked as the server checks them) against
 * the demo store instead of a server. Deterministic: the minutes come
 * from a seed of the person, the date and the minute.
 */
export const CLOCK_IN = 9 * 60;
export const DAY_END = 17 * 60 + 30;
/** The product's tracked-hours bound (16 hours), not law. */
export const BOUND_MINUTES = 960;

const CAPS = { activeTime: true, categories: false, screenshots: false,
  keystrokes: false, pageContents: false, windowTitles: false,
  webAddresses: false } as const;

export function consentRowOf(w: WfhAgentState, id: string)
  : ConsentRow | null {
  const c = w.consents[id];
  return c === undefined ? null : { employeeId: id,
    noticeVersion: c.noticeVersion, decision: c.decision, at: c.at };
}

const sess = (w: WfhAgentState, id: string) => w.sessions[id] ??
  { phase: "off" as const, token: null, refusal: null, batchesSent: 0 };

function put(w: WfhAgentState, id: string, on: string, day: WfhDayRecord)
  : WfhAgentState {
  return { ...w, days: { ...w.days, [id]: { ...w.days[id], [on]: day } } };
}

/** Handshake, then the first batch of today's remote record. */
export function startAgent(w: WfhAgentState, id: string, on: string)
  : WfhAgentState {
  let s = stepAgent(sess(w, id), { type: "start" });
  if (s.phase !== "handshake") return w;
  s = stepAgent(s, { type: "reply", message: answerHello({ type: "hello",
    protocol: AGENT_PROTOCOL_VERSION, agentId: `demo-${id}`,
    platform: "demo", capabilities: CAPS }, { latest: consentRowOf(w, id),
    noticeVersion: w.noticeVersion, categories: false,
    retentionDays: w.retentionDays }) });
  const next = { ...w, sessions: { ...w.sessions, [id]: s } };
  if (s.phase !== "running") return next;
  const today = w.days[id]?.[on];
  if (today !== undefined && !today.open) return next;
  const opened = today !== undefined ? next : put({ ...next,
    cursor: { ...next.cursor, [id]: CLOCK_IN } }, id, on, {
    clockIn: CLOCK_IN, clockOut: null, open: true, batches: [],
    pauses: [], source: "demo-agent" });
  return sendBatch(opened, id, on);
}

const closePauses = (ps: WfhPause[], at: number): WfhPause[] =>
  ps.map((p) => p.to === null ? { ...p, to: at } : p);

/** Departure at the cursor: the record closes and the agent stops. */
export function closeToday(w: WfhAgentState, id: string): WfhAgentState {
  const entries = Object.entries(w.days[id] ?? {});
  const open = entries.find(([, d]) => d.open);
  if (open === undefined) return w;
  const at = w.cursor[id] ?? open[1].clockIn;
  return put({ ...w, sessions: { ...w.sessions, [id]: stepAgent(
    sess(w, id), { type: "stop" }) } }, id, open[0], { ...open[1],
    open: false, clockOut: at, pauses: closePauses(open[1].pauses, at) });
}

function stored(day: WfhDayRecord, on: string): Set<string> {
  return new Set(day.batches.flatMap((b) => batchMinutes(on, b)
    .map((m) => m.at)));
}

/** The next 60 minutes of today: sent while running, skipped (and
 * counted as paused) while paused. At 17:30 the record closes. */
export function sendBatch(w: WfhAgentState, id: string, on: string)
  : WfhAgentState {
  const s = sess(w, id);
  const day = w.days[id]?.[on];
  const from = w.cursor[id];
  if (day === undefined || !day.open || from === undefined ||
    (s.phase !== "running" && s.phase !== "paused")) return w;
  const count = Math.min(BATCH_TARGET_MINUTES, DAY_END - from);
  let next = w;
  if (s.phase === "running" && count > 0) {
    const batch = simulateBatch(`${id}|${on}|${from}`, from, count,
      day.pauses);
    const minutes = batchMinutes(on, batch);
    const r = minutes.length === 0 ? null : checkBatch({ type: "minutes",
      batchId: `${id}-${on}-${from}`, tokenId: s.token?.tokenId ?? "",
      attendanceId: `rec-${id}-${on}`, minutes }, {
      latest: consentRowOf(w, id), noticeVersion: w.noticeVersion,
      categories: false, record: { id: `rec-${id}-${on}`,
        clockIn: minuteIso(on, day.clockIn), clockOut: null,
        boundMinutes: BOUND_MINUTES },
      pauses: day.pauses.map((p) => ({ start: minuteIso(on, p.from),
        end: p.to === null ? null : minuteIso(on, p.to) })),
      stored: stored(day, on) });
    if (r !== null && !r.ok) {
      return { ...w, sessions: { ...w.sessions, [id]: stepAgent(s,
        { type: "reply", message: { type: "refuse", code: r.code } }) } };
    }
    if (r !== null) {
      next = put({ ...w, sessions: { ...w.sessions, [id]: stepAgent(s,
        { type: "sent" }) } }, id, on, { ...day,
        batches: [...day.batches, batch] });
    }
  }
  const cursor = from + count;
  next = { ...next, cursor: { ...next.cursor, [id]: cursor } };
  return cursor >= DAY_END ? closeToday(next, id) : next;
}

interface Plan { clockIn: number; clockOut: number | null; sentTo: number;
  pauses: WfhPause[]; idle: number }

const pz = (from: number, to: number, reason: PauseReason): WfhPause =>
  ({ from, to, reason });

/** Five fixed shapes, one per earlier working day, so each flag shows
 * once: a lunch break, a plain day, a missing departure, a mostly idle
 * day with a long appointment, and a day the agent stopped early. */
const PLANS: readonly Plan[] = [
  { clockIn: 540, clockOut: 1050, sentTo: 1050, idle: 0.15,
    pauses: [pz(780, 825, "break")] },
  { clockIn: 525, clockOut: 1035, sentTo: 1035, idle: 0.15, pauses: [] },
  { clockIn: 480, clockOut: null, sentTo: 1440, idle: 0.15, pauses: [] },
  { clockIn: 540, clockOut: 1050, sentTo: 1050, idle: 0.6,
    pauses: [pz(600, 700, "appointment")] },
  { clockIn: 550, clockOut: 1060, sentTo: 1000, idle: 0.15, pauses: [] },
];

/** The five working days before today, filled as if agreed then
 * (labelled so on the page). Days already stored are kept. */
export function fillHistory(w: WfhAgentState, id: string, on: string)
  : WfhAgentState {
  if (w.consents[id]?.decision !== "granted") return w;
  let next = w;
  workingDaysBefore(on, PLANS.length).forEach((date, i) => {
    const p = PLANS[i]!;
    if (next.days[id]?.[date] !== undefined) return;
    next = put(next, id, date, { clockIn: p.clockIn,
      clockOut: p.clockOut, open: false, pauses: p.pauses,
      source: "demo-agent", batches: simulateSpan(`${id}|${date}`,
        p.clockIn, p.sentTo, p.pauses, BATCH_TARGET_MINUTES, p.idle) });
  });
  return next;
}
