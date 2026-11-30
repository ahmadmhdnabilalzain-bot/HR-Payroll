/**
 * The error report our own server stores (24al, 24cy): one scrubbed
 * line per error with no personal data and no pay. The browser builds
 * it with `scrubReport`; the server checks it again with
 * `reportProblems` and refuses a report that still carries a value.
 *
 * The rule is a fixed point: a field is clean when scrubbing it again
 * changes nothing. A message that still holds an email, a phone, an
 * Emirates ID, an IBAN, a quoted or capitalised name or an amount is
 * changed by `scrubText`, so it is refused.
 */
import { routePattern } from "./route";
import { opaqueUserId, sha256Hex } from "./sha256";
import { scrubText } from "./text";

export interface ErrorReport {
  /** 16 hex digits: the error's kind, message and route, hashed. */
  fingerprint: string;
  message: string;
  /** A route pattern (`/people/:id`), never an address with values. */
  route: string;
  release: string;
  tenant: string;
  /** 16 hex digits (`opaqueUserId`), never the id itself. */
  userHash: string;
  /** The seat or role the person was using (`it`, `hr`, ...). */
  seat: string;
  /** When it happened, ISO 8601 UTC. */
  at: string;
  /** How many times it happened in this report (1 to 10000). */
  count: number;
}

/** What the browser hands over before scrubbing. */
export interface RawReport {
  kind: string;
  message: string;
  /** A path or address; it becomes a pattern. */
  route: string;
  release: string;
  tenant: string;
  /** The person's own id; only its hash leaves. */
  userId: string;
  seat: string;
  at: string;
  count?: number;
}

export type ReportField = keyof ErrorReport;

export const HEX16 = /^[0-9a-f]{16}$/u;
export const MAX_MESSAGE = 500;
const RELEASE =
  /^(?:[0-9a-f]{7,40}|v?\d{1,3}(?:\.\d{1,3}){1,2}|demo|unknown)$/u;
const TENANT = /^[a-z][a-z0-9-]{0,39}$/u;
const SEAT = /^[a-z][a-z0-9_-]{0,31}$/u;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u;
const LONG_DIGITS = /\d{7,}/u;

/** The fingerprint of an error: its kind, clean message and route. */
export function fingerprintOf(kind: string, message: string,
  route: string): string {
  return sha256Hex(`${kind}\n${message}\n${route}`).slice(0, 16);
}

/** True when scrubbing the text again would change it. */
export function carriesData(text: string): boolean {
  return scrubText(text) !== text;
}

/**
 * The fields of a report that still carry a value, or are not in their
 * shape. Empty means the report may be stored.
 */
export function reportProblems(r: ErrorReport): ReportField[] {
  const out: ReportField[] = [];
  const bad = (k: ReportField, ok: boolean) => { if (!ok) out.push(k); };
  bad("fingerprint", HEX16.test(r.fingerprint));
  bad("message", r.message.length > 0 &&
    r.message.length <= MAX_MESSAGE && !carriesData(r.message));
  bad("route", routePattern(r.route) === r.route);
  bad("release", RELEASE.test(r.release));
  bad("tenant", TENANT.test(r.tenant) && !LONG_DIGITS.test(r.tenant));
  bad("userHash", HEX16.test(r.userHash));
  bad("seat", SEAT.test(r.seat));
  bad("at", ISO.test(r.at) && !Number.isNaN(Date.parse(r.at)));
  bad("count", Number.isSafeInteger(r.count) && r.count >= 1 &&
    r.count <= 10000);
  return out;
}

/**
 * Builds the report that may leave the browser, or null. Fails closed:
 * a scrubber that throws, or a result that still carries a value,
 * drops the event (`onDrop` hears why, by name only).
 */
export function scrubReport(raw: RawReport,
  masks: readonly ((s: string) => string)[] = [],
  onDrop?: (reason: string) => void): ErrorReport | null {
  try {
    const message = scrubText(raw.message, masks).slice(0, MAX_MESSAGE);
    const route = routePattern(raw.route);
    const kind = /^[A-Za-z]{1,40}$/u.test(raw.kind) ? raw.kind : "Error";
    const r: ErrorReport = { fingerprint: fingerprintOf(kind, message,
      route), message, route, release: raw.release, tenant: raw.tenant,
    userHash: opaqueUserId(raw.userId), seat: raw.seat, at: raw.at,
    count: raw.count ?? 1 };
    const problems = reportProblems(r);
    if (problems.length > 0) {
      onDrop?.(`unclean:${problems.join(",")}`);
      return null;
    }
    return r;
  } catch (err) {
    onDrop?.(err instanceof Error ? err.name : "unknown");
    return null;
  }
}
