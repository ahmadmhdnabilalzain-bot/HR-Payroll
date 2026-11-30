import { enabled } from "../tenant/modules";
import { tenantConfig } from "../tenant/tenant";
import { DEFAULTS } from "./defaults";

/**
 * The idle reminder's numbers, from the tenant's configuration
 * (`modules.session.settings`), each with a default. A value that is
 * missing, not a number or not above zero falls back to its default.
 * The idle time and the long-session time are also held to the
 * tenant's own session limits (`security.sessionIdleMinutes`,
 * `sessionAbsoluteMinutes`), so the reminder never waits longer than
 * the session itself is allowed to.
 *
 * A demo tenant (kind "sandbox") has the reminder off, so a presenter
 * is never signed out mid-demo; the test-only query (`sessionIdleSeconds`
 * or `sessionCountdownSeconds`) switches it on again for the e2e specs.
 * A real tenant keeps the module and its defaults.
 */
export interface SessionSettings {
  /** False: no reminder, no notice. */
  enabled: boolean;
  /** No activity for this long shows "Still there?". */
  idleMs: number;
  /** Time to answer before the app signs out. */
  countdownMs: number;
  /** Signed in for this long shows the quiet notice. */
  longSessionMs: number;
}

const MIN = 60_000;
const HOUR = 60 * MIN;

/** A usable positive number, else the fallback. */
export function positive(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v
    : fallback;
}

/**
 * A test-only way to shorten the waits (`?sessionIdleSeconds=3
 * &sessionCountdownSeconds=6`). It can only shorten: a value that is
 * not below the configured one is ignored, so it can never lengthen or
 * switch off the reminder.
 */
export function shorten(configuredMs: number, asked: string | null):
  number {
  if (asked === null || asked.trim() === "") return configuredMs;
  const ms = Number(asked) * 1000;
  return Number.isFinite(ms) && ms >= 1000 && ms < configuredMs ? ms
    : configuredMs;
}

export function sessionSettings(search: string = typeof location ===
  "undefined" ? "" : location.search): SessionSettings {
  const c = tenantConfig();
  const s = c.modules["session"]?.settings ?? {};
  const idle = Math.min(
    positive(s["idleMinutes"], DEFAULTS.idleMinutes),
    c.security.sessionIdleMinutes) * MIN;
  const countdown = positive(s["countdownSeconds"],
    DEFAULTS.countdownSeconds) * 1000;
  const long = Math.min(
    positive(s["longSessionHours"], DEFAULTS.longSessionHours) * HOUR,
    c.security.sessionAbsoluteMinutes * MIN);
  const q = new URLSearchParams(search);
  const demo = c.kind === "sandbox" && !q.has("sessionIdleSeconds") &&
    !q.has("sessionCountdownSeconds");
  return {
    enabled: enabled("session") && !demo,
    idleMs: shorten(idle, q.get("sessionIdleSeconds")),
    countdownMs: shorten(countdown, q.get("sessionCountdownSeconds")),
    longSessionMs: long,
  };
}
