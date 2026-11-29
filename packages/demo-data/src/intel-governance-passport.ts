import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { displayDate } from "./display";
import type { DemoCompany } from "./types";
import { EXPIRY_KIND_WORD, expiryFeed, type ExpiryKind } from "./wpe-expiry";

/**
 * Idea 3 (spec 3): the client-site credential passport. A worker is
 * cleared for a site only while every paper the site asks for is in
 * date, today and to the end of the assignment. Identity papers come
 * from the ONE expiry feed. The feed has no kinds for site medical
 * fitness, safety induction or a driving licence (adding kinds would
 * move every count that reads the feed), so those sit in a second
 * register with the same row shape; the two are read together here and
 * fold into the feed when it accepts site kinds. No pay appears here.
 */

export type SiteKind = "medical-fitness" | "safety-induction" |
  "driving-licence";
export type RequiredKind = ExpiryKind | SiteKind;

export const SITE_KIND_WORD: Record<SiteKind, string> = {
  "medical-fitness": "Medical fitness", "safety-induction":
    "Safety induction", "driving-licence": "Driving licence" };

export const kindWord = (k: RequiredKind): string =>
  k in SITE_KIND_WORD ? SITE_KIND_WORD[k as SiteKind]
    : EXPIRY_KIND_WORD[k as ExpiryKind];

/** A site and the set of papers it asks for: data per site. */
export interface Site {
  id: string;
  name: string;
  /** The client's name for the site is the client's own data. */
  client: string;
  requires: readonly RequiredKind[];
  /** The assignment ends on this date (ISO). */
  assignmentEnds: string;
}

export const SITES: readonly Site[] = [
  { id: "site-a", name: "North plant", client: "Client A (sample)",
    requires: ["emirates-id", "residence-visa", "labour-card",
      "medical-fitness", "safety-induction"],
    assignmentEnds: "2026-12-31" },
  { id: "site-b", name: "City office block", client: "Client B (sample)",
    requires: ["emirates-id", "residence-visa", "safety-induction"],
    assignmentEnds: "2026-11-30" },
  { id: "site-c", name: "Port yard", client: "Client C (sample)",
    requires: ["emirates-id", "labour-card", "medical-fitness",
      "safety-induction", "driving-licence"],
    assignmentEnds: "2027-01-31" },
];

/** Who is assigned where (the read-only roster hook's seed). */
const ASSIGNED: Record<string, readonly string[]> = {
  "site-a": ["emp-017", "emp-020", "emp-021", "emp-031", "emp-016"],
  "site-b": ["emp-018", "emp-029", "emp-005"],
  "site-c": ["emp-016", "emp-025", "emp-031"],
};

/** The read-only roster hook (real: the shifts module). */
export interface RosterHook {
  assignments(siteId: string, date: string): string[];
}

export const seedRoster: RosterHook = {
  assignments: (siteId) => [...(ASSIGNED[siteId] ?? [])] };

/** The second register: [employee, kind, days from the demo date]. */
const SITE_REGISTER: readonly [string, SiteKind, number][] = [
  ["emp-017", "medical-fitness", 210], ["emp-017", "safety-induction", 300],
  ["emp-020", "medical-fitness", 150], ["emp-020", "safety-induction", 90],
  ["emp-021", "medical-fitness", 400], ["emp-021", "safety-induction", 330],
  ["emp-012", "medical-fitness", 260], ["emp-012", "safety-induction", 280],
  ["emp-016", "medical-fitness", 190], ["emp-016", "safety-induction", -3],
  ["emp-016", "driving-licence", 500],
  ["emp-018", "safety-induction", 140],
  ["emp-029", "safety-induction", 365],
  ["emp-025", "medical-fitness", 20], ["emp-025", "safety-induction", 250],
  ["emp-025", "driving-licence", 600],
  ["emp-031", "medical-fitness", 175], ["emp-031", "safety-induction", 220],
  ["emp-031", "driving-licence", 45],
];

export interface PaperRow {
  employeeId: string;
  kind: RequiredKind;
  expiresOn: string;
  source: "feed" | "site register";
}

/** Every paper the passport reads: the feed's, then the site register. */
export function passportRows(c: DemoCompany): PaperRow[] {
  const feed: PaperRow[] = expiryFeed(c).filter((r) =>
    r.employeeId !== null).map((r) => ({ employeeId: r.employeeId!,
    kind: r.kind, expiresOn: r.expiresOn, source: "feed" as const }));
  const site: PaperRow[] = SITE_REGISTER.map(([employeeId, kind, days]) =>
    ({ employeeId, kind, expiresOn: addDays(AS_OF, days),
      source: "site register" as const }));
  return [...feed, ...site];
}

export type SiteClearance = "cleared" | "warn" | "blocked";

export interface PaperCheck {
  kind: RequiredKind;
  label: string;
  state: SiteClearance;
  expiresOn: string | null;
  note: string;
  source: PaperRow["source"] | "none";
}

export interface WorkerClearance {
  employeeId: string;
  state: SiteClearance;
  checks: PaperCheck[];
  /** The words for the dispatch list. */
  reasons: string[];
}

const RANK: Record<SiteClearance, number> = { cleared: 0, warn: 1, blocked: 2 };
const worst = (a: SiteClearance, b: SiteClearance): SiteClearance =>
  RANK[a] >= RANK[b] ? a : b;

/**
 * SiteClearance of one worker for one site on a date. Blocked: a paper is
 * missing or ended. Warn: a paper ends within `warnDays`, or before the
 * assignment ends. Otherwise cleared. There is no override.
 */
export function clearanceFor(rows: readonly PaperRow[], site: Site,
  employeeId: string, onDate: string, warnDays: number): WorkerClearance {
  const checks = site.requires.map((kind): PaperCheck => {
    const mine = rows.filter((r) => r.employeeId === employeeId &&
      r.kind === kind).sort((a, b) => b.expiresOn.localeCompare(a.expiresOn));
    const r = mine[0];
    const label = kindWord(kind);
    if (r === undefined) {
      return { kind, label, state: "blocked", expiresOn: null,
        note: `${label}: none on file.`, source: "none" };
    }
    const left = daysBetween(onDate, r.expiresOn);
    const date = displayDate(r.expiresOn);
    if (left < 0) {
      return { kind, label, state: "blocked", expiresOn: r.expiresOn,
        note: `${label}: ended ${date}.`, source: r.source };
    }
    if (left <= warnDays) {
      return { kind, label, state: "warn", expiresOn: r.expiresOn,
        note: `${label}: ends ${date}, in ${left} days.`,
        source: r.source };
    }
    if (r.expiresOn < site.assignmentEnds) {
      return { kind, label, state: "warn", expiresOn: r.expiresOn,
        note: `${label}: ends ${date}, before the assignment ends ` +
          `(${displayDate(site.assignmentEnds)}).`, source: r.source };
    }
    return { kind, label, state: "cleared", expiresOn: r.expiresOn,
      note: `${label}: in date to ${date}.`, source: r.source };
  });
  const state = checks.reduce<SiteClearance>((s, k) => worst(s, k.state),
    "cleared");
  return { employeeId, state, checks, reasons: checks
    .filter((k) => k.state !== "cleared").map((k) => k.note) };
}

export const CLEARANCE_WORD: Record<SiteClearance, string> = {
  cleared: "Cleared", warn: "Cleared with a warning",
  blocked: "Not cleared" };

/** The dispatch board for a site on a date. */
export function siteBoard(c: DemoCompany, siteId: string, onDate: string,
  warnDays: number, hook: RosterHook = seedRoster): WorkerClearance[] {
  const site = SITES.find((s) => s.id === siteId);
  if (site === undefined) return [];
  const rows = passportRows(c);
  return hook.assignments(siteId, onDate).map((id) =>
    clearanceFor(rows, site, id, onDate, warnDays))
    .sort((a, b) => RANK[b.state] - RANK[a.state] ||
      a.employeeId.localeCompare(b.employeeId));
}

/** May a dispatcher send this worker? Blocked never; warn with an ack. */
export const mayDispatch = (state: SiteClearance, acknowledged: boolean)
  : boolean => state === "cleared" || (state === "warn" && acknowledged);
