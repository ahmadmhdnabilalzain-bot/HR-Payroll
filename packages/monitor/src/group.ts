/**
 * Reports grouped by fingerprint: when it was first and last seen, how
 * many times, by which seats, on which routes and in which releases.
 * Pure; the server and the web demo share it.
 */
import type { ErrorReport } from "./report";

export interface ErrorGroup {
  fingerprint: string;
  /** The newest report's message (all reports of a group share it). */
  message: string;
  firstSeen: string;
  lastSeen: string;
  /** The sum of the reports' counts. */
  count: number;
  reports: number;
  seats: string[];
  routes: string[];
  releases: string[];
  /** Distinct user hashes: how many people met it. */
  people: number;
}

const ms = (iso: string): number => Date.parse(iso);
const sorted = (s: Set<string>): string[] => [...s].sort();

/** One group per fingerprint, the most recently seen first. */
export function groupReports(reports: readonly ErrorReport[]):
  ErrorGroup[] {
  const by = new Map<string, ErrorReport[]>();
  for (const r of reports) {
    by.set(r.fingerprint, [...(by.get(r.fingerprint) ?? []), r]);
  }
  const out: ErrorGroup[] = [];
  for (const [fingerprint, rs] of by) {
    const inOrder = [...rs].sort((a, b) => ms(a.at) - ms(b.at));
    const first = inOrder[0]!;
    const last = inOrder[inOrder.length - 1]!;
    out.push({ fingerprint, message: last.message, firstSeen: first.at,
      lastSeen: last.at, count: rs.reduce((n, r) => n + r.count, 0),
      reports: rs.length,
      seats: sorted(new Set(rs.map((r) => r.seat))),
      routes: sorted(new Set(rs.map((r) => r.route))),
      releases: sorted(new Set(rs.map((r) => r.release))),
      people: new Set(rs.map((r) => r.userHash)).size });
  }
  return out.sort((a, b) => ms(b.lastSeen) - ms(a.lastSeen) ||
    a.fingerprint.localeCompare(b.fingerprint));
}
