import type {
  AgentErrorCode,
  AgentMessage,
  ConsentToken,
} from "./agent-protocol";

/**
 * The agent's own side of the protocol: which phase it is in and
 * what it may do there. Shared by the real agent and the demo agent.
 * Only "running" may capture minutes; every phase but "off" and
 * "refused" shows the indicator.
 */
export type AgentPhase = "off" | "handshake" | "running" | "paused" |
  "refused";

export interface AgentSession {
  phase: AgentPhase;
  token: ConsentToken | null;
  refusal: AgentErrorCode | null;
  batchesSent: number;
}

export const AGENT_OFF: AgentSession = { phase: "off", token: null,
  refusal: null, batchesSent: 0 };

export type AgentEvent =
  | { type: "start" }
  | { type: "reply"; message: AgentMessage }
  | { type: "sent" }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "stop" }
  | { type: "consent-withdrawn" };

/** Every phase change the protocol allows; anything else is ignored. */
export function stepAgent(s: AgentSession, e: AgentEvent): AgentSession {
  switch (e.type) {
    case "start":
      return s.phase === "off" || s.phase === "refused"
        ? { ...AGENT_OFF, phase: "handshake" } : s;
    case "reply": return onReply(s, e.message);
    case "sent":
      return s.phase === "running"
        ? { ...s, batchesSent: s.batchesSent + 1 } : s;
    case "pause":
      return s.phase === "running" ? { ...s, phase: "paused" } : s;
    case "resume":
      return s.phase === "paused" ? { ...s, phase: "running" } : s;
    case "stop": return AGENT_OFF;
    case "consent-withdrawn":
      return { ...AGENT_OFF, phase: "refused",
        refusal: "CONSENT_REQUIRED" };
  }
}

function onReply(s: AgentSession, m: AgentMessage): AgentSession {
  if (m.type === "welcome" && s.phase === "handshake") {
    return { ...s, phase: "running", token: m.token, refusal: null };
  }
  if (m.type === "refuse") {
    // A refused batch while running stops the agent only for consent.
    const fatal = s.phase === "handshake" ||
      m.code === "CONSENT_REQUIRED" || m.code === "CONSENT_TOKEN_STALE";
    return fatal ? { ...AGENT_OFF, phase: "refused", refusal: m.code } : s;
  }
  return s;
}

export const mayCapture = (s: AgentSession): boolean =>
  s.phase === "running";

/** The indicator must be on screen in these phases (no exceptions). */
export const indicatorRequired = (s: AgentSession): boolean =>
  s.phase === "handshake" || s.phase === "running" || s.phase === "paused";
