import { departmentText } from "./wp3";
import type { AuditEvent } from "./wp7";
import type { DemoCompany } from "./types";

/**
 * Idea 5 (spec 5): the approval-latency heatmap. Process data, not a
 * ranking of people: a record carries the requester's DEPARTMENT, the
 * request KIND and the approver's ROLE, never a name. A cell with fewer
 * requests than the minimum group is hidden, and a row or column total
 * that would let a hidden cell be worked out by subtraction is hidden
 * too. The demo trail is short, so a sample history (marked) joins the
 * decided pairs the trail does hold.
 */

/** Days from 1970-01-01 for a civil date (no clock, no Date). */
function daysFromCivil(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Milliseconds since the epoch for an ISO stamp with an optional offset. */
function isoMs(iso: string): number {
  const m = new RegExp("^(\\d{4})-(\\d{2})-(\\d{2})(?:T(\\d{2}):(\\d{2})"
    + "(?::(\\d{2}))?)?\\s*(Z|[+-]\\d{2}:\\d{2})?").exec(iso);
  if (m === null) return Number.NaN;
  const days = daysFromCivil(Number(m[1]), Number(m[2]), Number(m[3]));
  let t = ((days * 24 + Number(m[4] ?? 0)) * 60 + Number(m[5] ?? 0)) * 60
    + Number(m[6] ?? 0);
  const off = m[7];
  if (off !== undefined && off !== "Z") {
    const sign = off.startsWith("-") ? -1 : 1;
    t -= sign * (Number(off.slice(1, 3)) * 3600 + Number(off.slice(4, 6)) * 60);
  }
  return t * 1000;
}

export type LatencyKind = "leave" | "expense" | "hire" | "iban";
export type LatencyRole = "line-manager" | "hr" | "gm";

export const LATENCY_KINDS: readonly LatencyKind[] = ["leave", "expense",
  "hire", "iban"];
export const LATENCY_KIND_WORD: Record<LatencyKind, string> = {
  leave: "Leave", expense: "Expenses", hire: "Hiring",
  iban: "Account changes" };
export const LATENCY_ROLES: readonly LatencyRole[] = ["line-manager", "hr",
  "gm"];
export const LATENCY_ROLE_WORD: Record<LatencyRole, string> = {
  "line-manager": "Line manager", hr: "HR manager", gm: "General manager" };

export interface LatencyRecord {
  kind: LatencyKind;
  /** Department id (dept-ops), the requester's. */
  dept: string;
  role: LatencyRole;
  hours: number;
  source: "trail" | "sample";
}

/** Small deterministic generator (no clock, no Math.random). */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const BASE_HOURS: Record<LatencyKind, number> = { leave: 9, expense: 22,
  hire: 54, iban: 30 };
const ROLE_FACTOR: Record<LatencyRole, number> = { "line-manager": 0.8,
  hr: 1, gm: 1.9 };
/** Roles that decide each kind (leave starts with the line manager). */
const ROLES_OF: Record<LatencyKind, readonly LatencyRole[]> = {
  leave: ["line-manager", "hr"], expense: ["line-manager", "hr", "gm"],
  hire: ["hr", "gm"], iban: ["hr", "gm"] };

/** The sample history: decided requests over 90 days (a demo sample). */
export function sampleLatency(c: DemoCompany): LatencyRecord[] {
  const rnd = lcg(2026);
  const out: LatencyRecord[] = [];
  for (const d of c.departments) {
    const size = c.employees.filter((e) => e.departmentId === d.id).length;
    for (const kind of LATENCY_KINDS) {
      const base = { leave: 3, expense: 2, hire: 1.5, iban: 1 }[kind];
      const per = { leave: 1.5, expense: 1.2, hire: 0.4, iban: 0.3 }[kind];
      const n = Math.round((base + size * per) * (0.7 + rnd() * 0.6));
      for (let i = 0; i < n; i++) {
        const roles = ROLES_OF[kind];
        const role = roles[Math.floor(rnd() * roles.length)]!;
        const hours = Math.max(0.5, Math.round(BASE_HOURS[kind] *
          ROLE_FACTOR[role] * (0.4 + rnd() * 1.4) * 10) / 10);
        out.push({ kind, dept: d.id, role, hours, source: "sample" });
      }
    }
  }
  return out;
}

const KIND_OF: Record<string, LatencyKind> = { leave: "leave",
  expense: "expense" };

/** Decided pairs the audit trail holds (a request and its decision). */
export function trailLatency(c: DemoCompany,
  events: readonly AuditEvent[], roleOf: (actorId: string | null) =>
  LatencyRole): LatencyRecord[] {
  const asked = new Map<string, AuditEvent>();
  const out: LatencyRecord[] = [];
  for (const e of events) {
    const kind = KIND_OF[e.subject.kind];
    if (kind === undefined) continue;
    if (e.action === "leave.requested" || e.action === "expense.submitted") {
      asked.set(e.subject.id, e);
      continue;
    }
    const a = asked.get(e.subject.id);
    if (a === undefined || !/signed-off|declined/.test(e.action)) continue;
    const who = c.employees.find((x) => x.id === a.actorId);
    if (who === undefined) continue;
    const ms = isoMs(e.at) - isoMs(a.at);
    if (!(ms >= 0)) continue;
    out.push({ kind, dept: who.departmentId, role: roleOf(e.actorId),
      hours: Math.round(ms / 360000) / 10, source: "trail" });
  }
  return out;
}

export interface LatencyCell { n: number; median: number | null;
  hidden: boolean }

export interface LatencyGrid {
  rows: { id: string; label: string; cells: LatencyCell[];
    total: LatencyCell | null }[];
  columns: { id: LatencyKind; label: string; total: LatencyCell | null }[];
  grand: LatencyCell;
  minGroup: number;
}

export function median(xs: readonly number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  const v = s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
  return Math.round(v * 10) / 10;
}

const cell = (xs: readonly number[], min: number): LatencyCell => ({
  n: xs.length, median: xs.length < min ? null : median(xs),
  hidden: xs.length < min });

/**
 * The grid by department or by approver role. Hidden cells show no
 * number and no count beyond "fewer than the minimum". A row or column
 * with any hidden cell shows no total (no subtraction); the grand total
 * is always above the minimum or hidden itself.
 */
export function latencyGrid(records: readonly LatencyRecord[],
  by: "dept" | "role", minGroup: number,
  c: DemoCompany): LatencyGrid {
  const keys: { id: string; label: string }[] = by === "dept"
    ? c.departments.map((d) => ({ id: d.id,
      label: departmentText(d.id) }))
    : LATENCY_ROLES.map((r) => ({ id: r, label: LATENCY_ROLE_WORD[r] }));
  const pick = (r: LatencyRecord): string => by === "dept" ? r.dept : r.role;
  const rows = keys.map((k) => {
    const mine = records.filter((r) => pick(r) === k.id);
    const cells = LATENCY_KINDS.map((kind) => cell(mine.filter((r) =>
      r.kind === kind).map((r) => r.hours), minGroup));
    const total = cells.some((x) => x.hidden || x.n === 0) ? null
      : cell(mine.map((r) => r.hours), minGroup);
    return { id: k.id, label: k.label, cells, total };
  });
  const columns = LATENCY_KINDS.map((kind, i) => ({ id: kind,
    label: LATENCY_KIND_WORD[kind],
    total: rows.some((r) => r.cells[i]!.hidden || r.cells[i]!.n === 0)
      ? null : cell(records.filter((r) => r.kind === kind)
        .map((r) => r.hours), minGroup) }));
  return { rows, columns, minGroup,
    grand: cell(records.map((r) => r.hours), minGroup) };
}

export const LATENCY_NOTE = "Hours from the request to the decision, " +
  "the middle value. It shows where work waits. It is process data: no " +
  "person is named, ranked or compared.";
