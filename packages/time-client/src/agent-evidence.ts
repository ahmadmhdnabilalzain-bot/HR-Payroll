import type { AgentMinute } from "./agent-protocol";

/**
 * A day of work-from-home evidence from what the agent sent, the same
 * totals the server's views give (active, idle and paused minutes, and
 * an hourly split), plus the check against the clocked hours and the
 * flags a person reviews. Flags never change pay.
 *
 * Minutes are kept compactly: a batch is its first minute of the day
 * (Dubai time) and one character per minute: "1" active, "0" idle,
 * "-" not sent (paused, so nothing was captured).
 */
export interface CompactBatch { fromMinute: number; bits: string }
export interface DayPause { from: number; to: number | null }

export interface DayInput {
  date: string;
  /** Minutes from midnight, Dubai time. */
  clockIn: number;
  /** Null while open (today) or when departure was never logged. */
  clockOut: number | null;
  /** For a record still open: the minute it is now. Else null. */
  nowMinute: number | null;
  boundMinutes: number;
  batches: readonly CompactBatch[];
  pauses: readonly DayPause[];
}

export type EvidenceFlag = "no-clock-out" | "hours-differ" |
  "mostly-idle" | "long-pause";

export interface DayEvidence {
  date: string;
  activeMinutes: number;
  idleMinutes: number;
  pausedMinutes: number;
  clockedMinutes: number;
  /** Clocked less (active + idle + paused). */
  gapMinutes: number;
  batchCount: number;
  hours: { hour: string; active: number; idle: number }[];
  flags: EvidenceFlag[];
}

/** Clocked and tracked may differ by this much before a flag. */
export const HOURS_TOLERANCE_MINUTES = 15;
export const LONG_PAUSE_MINUTES = 60;

const DUBAI_MS = 4 * 3_600_000;

/** The UTC instant of a Dubai minute of a date, as the server keeps it. */
export function minuteIso(date: string, minute: number): string {
  const t = Date.parse(`${date}T00:00:00Z`) - DUBAI_MS + minute * 60_000;
  return new Date(t).toISOString();
}

/** A compact batch as the protocol's minutes (paused minutes left out). */
export function batchMinutes(date: string, b: CompactBatch)
  : AgentMinute[] {
  const out: AgentMinute[] = [];
  [...b.bits].forEach((c, i) => {
    if (c === "-") return;
    out.push({ at: minuteIso(date, b.fromMinute + i), active: c === "1",
      category: null });
  });
  return out;
}

function endOf(d: DayInput): number {
  const bound = d.clockIn + d.boundMinutes;
  if (d.clockOut !== null) return Math.min(d.clockOut, bound);
  return Math.min(d.nowMinute ?? bound, bound);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** One day's evidence: totals, hours, the clock check and the flags. */
export function dayEvidence(d: DayInput): DayEvidence {
  const end = endOf(d);
  const hours = new Map<string, { active: number; idle: number }>();
  let active = 0;
  let idle = 0;
  for (const b of d.batches) {
    [...b.bits].forEach((c, i) => {
      if (c === "-") return;
      const h = pad(Math.floor((b.fromMinute + i) / 60) % 24);
      const row = hours.get(h) ?? { active: 0, idle: 0 };
      if (c === "1") { active++; row.active++; } else { idle++; row.idle++; }
      hours.set(h, row);
    });
  }
  const paused = d.pauses.reduce((n, p) => n + Math.max(0,
    Math.min(p.to ?? end, end) - Math.max(p.from, d.clockIn)), 0);
  const clocked = Math.max(0, end - d.clockIn);
  const gap = clocked - active - idle - paused;
  const flags: EvidenceFlag[] = [];
  if (d.clockOut === null && d.nowMinute === null) flags.push("no-clock-out");
  if (Math.abs(gap) > HOURS_TOLERANCE_MINUTES) flags.push("hours-differ");
  if (idle > active && active + idle >= 60) flags.push("mostly-idle");
  if (paused > LONG_PAUSE_MINUTES) flags.push("long-pause");
  return { date: d.date, activeMinutes: active, idleMinutes: idle,
    pausedMinutes: paused, clockedMinutes: clocked, gapMinutes: gap,
    batchCount: d.batches.length,
    hours: [...hours].sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, r]) => ({ hour, ...r })),
    flags };
}
