import {
  AGENT_OFF,
  pauseStatus,
  RETENTION_DEFAULT_DAYS,
  resumeStatus,
  stepAgent,
  type AgentSession,
  type CompactBatch,
  type DayPause,
  type PauseReason,
} from "@payroll/time-client/agent";
import { closeToday, fillHistory, sendBatch, startAgent } from "./agent";

/**
 * The work-from-home desktop agent in the demo store (one slice, one
 * key). Empty at the start: nothing exists until a person agrees and
 * starts the Demo agent, so the default story is untouched. Every
 * action carries the demo's date; nothing here reads a clock.
 */
export interface WfhConsentRow {
  decision: "granted" | "declined" | "withdrawn";
  on: string;
  /** The instant of the decision (ISO), for the consent token. */
  at: string;
  noticeVersion: number;
}

export interface WfhPause extends DayPause { reason: PauseReason }

export interface WfhDayRecord {
  /** Clock-in and clock-out, minutes from midnight (Dubai). */
  clockIn: number;
  clockOut: number | null;
  /** Today's record is open until the agent closes it. */
  open: boolean;
  batches: CompactBatch[];
  pauses: WfhPause[];
  source: "demo-agent";
}

export interface WfhAgentState {
  noticeVersion: number;
  consents: Record<string, WfhConsentRow>;
  sessions: Record<string, AgentSession>;
  days: Record<string, Record<string, WfhDayRecord>>;
  /** Today's demo clock per person: the next minute to send. */
  cursor: Record<string, number>;
  retentionDays: number;
  /** Day records moved to the archive by a purge or a withdrawal. */
  archived: number;
  seq: number;
}

export interface WfhAgentSlice { wfhAgent: WfhAgentState }

export const WFH_AGENT_INITIAL: WfhAgentSlice = { wfhAgent: {
  noticeVersion: 1, consents: {}, sessions: {}, days: {}, cursor: {},
  retentionDays: RETENTION_DEFAULT_DAYS, archived: 0, seq: 0 } };

type Emp = { employeeId: string; on: string };
export type WfhAgentAction =
  | ({ type: "wfha-consent"; decision: "granted" | "declined" } & Emp)
  | ({ type: "wfha-withdraw"; archive: boolean } & Emp)
  | ({ type: "wfha-start" } & Emp)
  | ({ type: "wfha-send" } & Emp)
  | ({ type: "wfha-pause"; reason: PauseReason } & Emp)
  | ({ type: "wfha-resume" } & Emp)
  | ({ type: "wfha-stop" } & Emp)
  | ({ type: "wfha-history" } & Emp)
  | { type: "wfha-retention"; days: number; keepFrom: string; by: string;
    on: string };

export const sessionOf = (w: WfhAgentState, id: string): AgentSession =>
  w.sessions[id] ?? AGENT_OFF;

function consent(w: WfhAgentState, a: Extract<WfhAgentAction,
  { type: "wfha-consent" }>): WfhAgentState {
  const seq = w.seq + 1;
  // A whole minute after 08:00 on the demo date: stable, and new per
  // decision, so a new grant gives a new token.
  const at = `${a.on}T04:${String(seq % 60).padStart(2, "0")}:00.000Z`;
  return { ...w, seq, consents: { ...w.consents, [a.employeeId]: {
    decision: a.decision, on: a.on, at, noticeVersion: w.noticeVersion } } };
}

function withdraw(w: WfhAgentState, a: Extract<WfhAgentAction,
  { type: "wfha-withdraw" }>): WfhAgentState {
  const was = w.consents[a.employeeId];
  if (was?.decision !== "granted") return w;
  const s = stepAgent(sessionOf(w, a.employeeId),
    { type: "consent-withdrawn" });
  const closed = closeToday(w, a.employeeId);
  const { [a.employeeId]: mine = {}, ...rest } = closed.days;
  return { ...closed, seq: w.seq + 1,
    consents: { ...w.consents, [a.employeeId]: { ...was,
      decision: "withdrawn", on: a.on } },
    sessions: { ...w.sessions, [a.employeeId]: s },
    days: a.archive ? rest : closed.days,
    archived: w.archived + (a.archive ? Object.keys(mine).length : 0) };
}

function pause(w: WfhAgentState, id: string, on: string,
  reason: PauseReason | null): WfhAgentState {
  const s = sessionOf(w, id);
  const day = w.days[id]?.[on];
  const at = w.cursor[id];
  const ok = reason === null ? resumeStatus(s.phase === "paused")
    : pauseStatus(s.phase === "paused", reason);
  if (day === undefined || at === undefined || !day.open || ok !== "ok" ||
    (reason !== null && s.phase !== "running")) return w;
  const pauses = reason === null
    ? day.pauses.map((p) => p.to === null ? { ...p, to: at } : p)
    : [...day.pauses, { from: at, to: null, reason }];
  return { ...w, sessions: { ...w.sessions, [id]: stepAgent(s,
    { type: reason === null ? "resume" : "pause" }) },
  days: { ...w.days, [id]: { ...w.days[id], [on]: { ...day, pauses } } } };
}

function retention(w: WfhAgentState, a: Extract<WfhAgentAction,
  { type: "wfha-retention" }>): WfhAgentState {
  let moved = 0;
  const days: WfhAgentState["days"] = {};
  for (const [id, byDate] of Object.entries(w.days)) {
    days[id] = Object.fromEntries(Object.entries(byDate).filter(([d]) => {
      const keep = d >= a.keepFrom;
      if (!keep) moved++;
      return keep;
    }));
  }
  return { ...w, retentionDays: a.days, days, archived: w.archived + moved };
}

function step(w: WfhAgentState, a: WfhAgentAction): WfhAgentState {
  switch (a.type) {
    case "wfha-consent": return consent(w, a);
    case "wfha-withdraw": return withdraw(w, a);
    case "wfha-start": return startAgent(w, a.employeeId, a.on);
    case "wfha-send": return sendBatch(w, a.employeeId, a.on);
    case "wfha-history": return fillHistory(w, a.employeeId, a.on);
    case "wfha-pause": return pause(w, a.employeeId, a.on, a.reason);
    case "wfha-resume": return pause(w, a.employeeId, a.on, null);
    case "wfha-stop": {
      // Stopping ends an open pause at the demo clock, then stops.
      const ended = sessionOf(w, a.employeeId).phase === "paused"
        ? pause(w, a.employeeId, a.on, null) : w;
      return { ...ended, sessions: { ...ended.sessions,
        [a.employeeId]: stepAgent(sessionOf(w, a.employeeId),
          { type: "stop" }) } };
    }
    case "wfha-retention": return retention(w, a);
  }
}

export function reduceWfhAgent<S extends WfhAgentSlice>(s: S,
  a: WfhAgentAction): S {
  const next = step(s.wfhAgent, a);
  return next === s.wfhAgent ? s : { ...s, wfhAgent: next };
}
