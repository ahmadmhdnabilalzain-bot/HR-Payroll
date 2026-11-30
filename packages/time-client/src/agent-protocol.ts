import {
  assertAgentCapabilities,
  FORBIDDEN_CAPABILITIES,
  type AgentCapabilities,
} from "./desktop-agent";

/**
 * The work-from-home desktop agent protocol, version 1, as pure data
 * and checks (docs/specs/2026-11-30-wfh-agent-protocol.md). The real
 * agent and the demo agent in the web app both speak it, so the rules
 * live once: the handshake, the consent token, the heartbeat, minute
 * batches, pause and resume, and the retention purge. No clock, no
 * network: every time is passed in.
 */
export const AGENT_PROTOCOL_VERSION = 1;
export const HEARTBEAT_SECONDS = 60;
/** The server's upload limit (packages/api wfh limits). */
export const BATCH_MAX_MINUTES = 240;
/** What an agent sends at a time when nothing is wrong. */
export const BATCH_TARGET_MINUTES = 60;
export const RETENTION_MIN_DAYS = 1;
export const RETENTION_MAX_DAYS = 3650;
/** Product default shown on the page; the company sets its own. */
export const RETENTION_DEFAULT_DAYS = 30;

/** Never captured, with no switch: the five capabilities that must be
 * the literal false (desktop-agent.ts), in protocol words. */
export const NEVER_CAPTURED = FORBIDDEN_CAPABILITIES;

export type AgentPlatform = "macos" | "windows" | "linux" | "demo";

export type AgentErrorCode =
  | "PROTOCOL_VERSION_UNSUPPORTED"
  | "FORBIDDEN_CAPABILITY"
  | "CONSENT_REQUIRED"
  | "CONSENT_TOKEN_STALE"
  | "TRACKING_PAUSED"
  | "NOT_REMOTE_RECORD"
  | "SAMPLE_OUTSIDE_CLOCKED_TIME"
  | "BATCH_EMPTY"
  | "BATCH_TOO_LARGE"
  | "BATCH_NOT_IN_ORDER"
  | "BATCH_DUPLICATE_MINUTE"
  | "MINUTE_NOT_WHOLE"
  | "CATEGORY_NOT_COLLECTED"
  | "ALREADY_PAUSED"
  | "NOT_PAUSED"
  | "PAUSE_REASON_REQUIRED"
  | "RETENTION_OUT_OF_RANGE";

export const AGENT_ERROR_CODES: readonly AgentErrorCode[] = [
  "PROTOCOL_VERSION_UNSUPPORTED", "FORBIDDEN_CAPABILITY",
  "CONSENT_REQUIRED", "CONSENT_TOKEN_STALE", "TRACKING_PAUSED",
  "NOT_REMOTE_RECORD", "SAMPLE_OUTSIDE_CLOCKED_TIME", "BATCH_EMPTY",
  "BATCH_TOO_LARGE", "BATCH_NOT_IN_ORDER", "BATCH_DUPLICATE_MINUTE",
  "MINUTE_NOT_WHOLE", "CATEGORY_NOT_COLLECTED", "ALREADY_PAUSED",
  "NOT_PAUSED", "PAUSE_REASON_REQUIRED", "RETENTION_OUT_OF_RANGE"];

/** Why a person paused. A fixed list: no free text is sent. */
export const PAUSE_REASONS = ["break", "personal", "appointment",
  "other"] as const;
export type PauseReason = typeof PAUSE_REASONS[number];

/** The person's decision the agent is allowed to run under. */
export interface ConsentToken {
  tokenId: string;
  employeeId: string;
  noticeVersion: number;
  grantedAt: string;
}

/** One minute: active yes or no, and a category or null. Nothing else
 * (the same shape as the server's activity minute). */
export interface AgentMinute {
  at: string;
  active: boolean;
  category: string | null;
}

export type AgentMessage =
  | { type: "hello"; protocol: number; agentId: string;
    platform: AgentPlatform; capabilities: AgentCapabilities }
  | { type: "welcome"; protocol: number; token: ConsentToken;
    heartbeatSeconds: number; batchMaxMinutes: number;
    categories: boolean; retentionDays: number }
  | { type: "refuse"; code: AgentErrorCode; index?: number }
  | { type: "heartbeat"; at: string; state: "running" | "paused" }
  | { type: "minutes"; batchId: string; tokenId: string;
    attendanceId: string; minutes: AgentMinute[] }
  | { type: "ack"; batchId: string; accepted: number;
    duplicates: number }
  | { type: "pause"; at: string; reason: PauseReason }
  | { type: "resume"; at: string }
  | { type: "purge"; keepFrom: string };

/** The consent decision as the server holds it (latest row). */
export interface ConsentRow {
  employeeId: string;
  noticeVersion: number;
  decision: "granted" | "declined" | "withdrawn";
  at: string;
}

/** A stable token id: the same decision always gives the same id. */
export function consentTokenFor(c: ConsentRow): ConsentToken | null {
  if (c.decision !== "granted") return null;
  return { tokenId: `ct-${c.employeeId}-v${c.noticeVersion}-${c.at}`,
    employeeId: c.employeeId, noticeVersion: c.noticeVersion,
    grantedAt: c.at };
}

/** A token is good while it names the latest decision, that decision
 * is a grant, and the notice has not changed since. */
export function tokenStatus(token: ConsentToken, latest: ConsentRow |
  null, noticeVersion: number): "ok" | AgentErrorCode {
  if (latest === null || latest.decision !== "granted") {
    return "CONSENT_REQUIRED";
  }
  const current = consentTokenFor(latest);
  if (latest.noticeVersion !== noticeVersion ||
    current?.tokenId !== token.tokenId) return "CONSENT_TOKEN_STALE";
  return "ok";
}

export interface ServerTerms {
  latest: ConsentRow | null;
  noticeVersion: number;
  categories: boolean;
  retentionDays: number;
}

/** The server's answer to a hello: a welcome with the token, or the
 * first reason to refuse. Capabilities are checked before consent. */
export function answerHello(m: Extract<AgentMessage, { type: "hello" }>,
  t: ServerTerms): AgentMessage {
  if (m.protocol !== AGENT_PROTOCOL_VERSION) {
    return { type: "refuse", code: "PROTOCOL_VERSION_UNSUPPORTED" };
  }
  try {
    assertAgentCapabilities(m.capabilities);
  } catch {
    return { type: "refuse", code: "FORBIDDEN_CAPABILITY" };
  }
  const token = t.latest === null ? null : consentTokenFor(t.latest);
  if (token === null || t.latest?.noticeVersion !== t.noticeVersion) {
    return { type: "refuse", code: "CONSENT_REQUIRED" };
  }
  return { type: "welcome", protocol: AGENT_PROTOCOL_VERSION, token,
    heartbeatSeconds: HEARTBEAT_SECONDS,
    batchMaxMinutes: BATCH_MAX_MINUTES, categories: t.categories,
    retentionDays: t.retentionDays };
}

/** The first day still kept (ISO date): `asOf` less `days`. */
export function retentionKeepFrom(asOf: string, days: number): string {
  const t = Date.parse(`${asOf}T00:00:00Z`) - days * 86_400_000;
  return new Date(t).toISOString().slice(0, 10);
}

export function retentionStatus(days: number): "ok" | AgentErrorCode {
  return Number.isInteger(days) && days >= RETENTION_MIN_DAYS &&
    days <= RETENTION_MAX_DAYS ? "ok" : "RETENTION_OUT_OF_RANGE";
}

/** The days a purge would move out of use: every day before keepFrom. */
export function purgePreview<T extends { date: string }>(
  days: readonly T[], keepFrom: string): T[] {
  return days.filter((d) => d.date < keepFrom);
}

export function pauseStatus(paused: boolean, reason: string | null)
  : "ok" | AgentErrorCode {
  if (paused) return "ALREADY_PAUSED";
  return reason !== null &&
    (PAUSE_REASONS as readonly string[]).includes(reason)
    ? "ok" : "PAUSE_REASON_REQUIRED";
}

export const resumeStatus = (paused: boolean): "ok" | AgentErrorCode =>
  paused ? "ok" : "NOT_PAUSED";
