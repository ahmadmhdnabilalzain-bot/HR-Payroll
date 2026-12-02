import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { Role } from "../demo/state";

/**
 * Agent and broker commission statements, a month at a time (insurer
 * module `commissions`): HR prepares the month, the General manager
 * signs it off or declines it as one batch, HR then books it. One slice
 * in the demo store, append-only like the staff commission slice: every
 * step names who, their role and the demo's date, and has an undo.
 * Booking records that the statements went to payment outside this
 * product; nothing is paid here.
 */
export interface AgentStamp {
  by: string;
  role: Role;
  /** ISO date: the demo's today. */
  on: string;
}

/** A sign-off, or a decline with the reason it is given with. */
export type AgentDecision = AgentStamp & ({ verdict: "signed" }
  | { verdict: "declined"; reason: string });

export interface AgentMonth {
  prepared: AgentStamp;
  decision: AgentDecision | null;
  booked: AgentStamp | null;
}

export type AgentStatus = "open" | "waiting" | "signed" | "declined" |
  "booked";

export const agentStatus = (m: AgentMonth | undefined): AgentStatus =>
  m === undefined ? "open" : m.booked !== null ? "booked"
    : m.decision !== null ? m.decision.verdict : "waiting";

/**
 * A change to a setting of this module made in Setup (today one: the
 * clawback window). Append-only like the rest: who, their role and the
 * demo's date, and an undo that marks the edit undone.
 */
export interface AgentSettingEdit extends AgentStamp {
  id: number;
  key: "clawbackWindowDays";
  value: number;
  what: string;
  undone: boolean;
}

export interface AgentComSlice {
  /** Month key ("2026-10") to its batch. */
  agentMonths: Record<string, AgentMonth>;
  /** Setting changes, newest first. */
  agentSettings: AgentSettingEdit[];
  nextAgentSetting: number;
}

export type AgentComAction =
  | { type: "agentcom-prepare"; month: string; prepared: AgentStamp }
  | { type: "agentcom-unprepare"; month: string }
  | { type: "agentcom-decide"; month: string; decision: AgentDecision }
  | { type: "agentcom-undecide"; month: string }
  | { type: "agentcom-book"; month: string; booked: AgentStamp }
  | { type: "agentcom-unbook"; month: string }
  | { type: "agentcom-setting"; edit: Omit<AgentSettingEdit, "id" |
    "undone"> }
  | { type: "agentcom-setting-undo"; id: number };

export const AGENTCOM_INITIAL: AgentComSlice = { agentMonths: {},
  agentSettings: [], nextAgentSetting: 1 };

export function reduceAgentCom<S extends AgentComSlice>(s: S,
  a: AgentComAction): S {
  if (a.type === "agentcom-setting") {
    return { ...s, nextAgentSetting: s.nextAgentSetting + 1,
      agentSettings: [{ ...a.edit, id: s.nextAgentSetting,
        undone: false }, ...s.agentSettings] };
  }
  if (a.type === "agentcom-setting-undo") {
    return { ...s, agentSettings: s.agentSettings.map((e) =>
      e.id === a.id ? { ...e, undone: true } : e) };
  }
  const at = s.agentMonths[a.month];
  const put = (m: AgentMonth): S => ({ ...s,
    agentMonths: { ...s.agentMonths, [a.month]: m } });
  switch (a.type) {
    case "agentcom-prepare":
      return at !== undefined && at.decision?.verdict !== "declined" ? s
        : put({ prepared: a.prepared, decision: null, booked: null });
    case "agentcom-unprepare": {
      if (at === undefined || at.decision !== null) return s;
      const { [a.month]: _gone, ...rest } = s.agentMonths;
      return { ...s, agentMonths: rest };
    }
    case "agentcom-decide": {
      // The one rule for a decline: no valid reason, no decline.
      const d = a.decision;
      if (d.verdict === "declined" && !isDeclineReason(d.reason)) return s;
      if (at === undefined || at.decision !== null) return s;
      const decision: AgentDecision = d.verdict === "declined"
        ? { ...d, reason: cleanReason(d.reason) } : d;
      return put({ ...at, decision });
    }
    case "agentcom-undecide":
      return at === undefined || at.decision === null ||
        at.booked !== null ? s : put({ ...at, decision: null });
    case "agentcom-book":
      return at === undefined || at.decision?.verdict !== "signed" ||
        at.booked !== null ? s : put({ ...at, booked: a.booked });
    case "agentcom-unbook":
      return at === undefined || at.booked === null ? s
        : put({ ...at, booked: null });
  }
}
