import {
  evaluateAlerts,
  groupReports,
  type AlertRule,
  type ErrorGroup,
  type ErrorReport,
  type FiredAlert,
  uptimeSummary,
  type UptimeCheck,
} from "@payroll/monitor";
import type { HomeNotification } from "../demo/data/home-types";
import { addDays } from "../okr/dates";

/**
 * The monitoring log (LEDGER 24al, 24cy). Only ever added to: a saved
 * rule set, and a demo report (the IT manager's "send a demo error").
 * The seeded reports and checks are fictional ("Demo source"), built
 * from the demo's own date, never a clock. Nothing here is pay, a
 * name or an amount: a report is already scrubbed.
 */
interface Base {
  seq: number;
  /** The person's employee id. */
  by: string;
  /** The demo clock, ISO with the time. */
  on: string;
}

export type MonEvent = Base & (
  | { kind: "rules"; rules: AlertRule[] }
  | { kind: "report"; report: ErrorReport });

type Drop<E> = E extends MonEvent ? Omit<E, "seq"> : never;
export type MonDraftEvent = Drop<MonEvent>;
type Bare<E> = E extends MonEvent ? Omit<E, keyof Base> : never;
export type MonStep = Bare<MonEvent>;

export interface MonSlice {
  monLog: MonEvent[];
  nextMon: number;
}

export const MON_INITIAL: MonSlice = { monLog: [], nextMon: 1 };

/** Before the IT seat saves a rule set: tell IT of every new error. */
export const DEFAULT_RULES: readonly AlertRule[] = [
  { id: "new-error", name: "A new error", kind: "new",
    notify: { kind: "seat", id: "it" }, enabled: true },
];

export const rulesOf = (log: readonly MonEvent[]): AlertRule[] => {
  let r: AlertRule[] = [...DEFAULT_RULES];
  for (const e of log) if (e.kind === "rules") r = e.rules;
  return r;
};

export const versionOf = (log: readonly MonEvent[]): number =>
  log.filter((e) => e.kind === "rules").length;

// ---- the demo source ---------------------------------------------------

const H = (f: string): string => f.repeat(16).slice(0, 16);

const SEED: readonly { fp: string; message: string; route: string;
  seat: string; days: number; time: string; count: number; who: string }[] =
[
  { fp: "a1", message: "Cannot read properties of undefined (reading " +
    "'lines')", route: "/pay/:id", seat: "hr", days: 5, time: "07:12",
  count: 1, who: "1" },
  { fp: "a1", message: "Cannot read properties of undefined (reading " +
    "'lines')", route: "/pay/:id", seat: "hr", days: 3, time: "08:40",
  count: 2, who: "2" },
  { fp: "a1", message: "Cannot read properties of undefined (reading " +
    "'lines')", route: "/pay/:id", seat: "gm", days: 0, time: "06:55",
  count: 1, who: "3" },
  { fp: "b2", message: "Failed to load a data chunk", route: "/reports",
    seat: "gm", days: 2, time: "10:05", count: 1, who: "3" },
  { fp: "c3", message: "Timeout waiting for the list of lenders",
    route: "/setup/banks", seat: "hr", days: 1, time: "12:20", count: 3,
    who: "2" },
];

/** The fictional reports, dated from the demo's own day. */
export function seedReports(asOf: string): ErrorReport[] {
  return SEED.map((s) => ({ fingerprint: H(s.fp), message: s.message,
    route: s.route, release: "demo", tenant: "demo",
    userHash: H(s.who), seat: s.seat,
    at: `${addDays(asOf, -s.days)}T${s.time}:00.000Z`, count: s.count }));
}

/** Hourly checks over two days, with one short outage. */
export function seedChecks(asOf: string): UptimeCheck[] {
  const out: UptimeCheck[] = [];
  for (let d = 2; d >= 0; d--) {
    for (let h = 0; h < 24; h += 2) {
      const day = addDays(asOf, -d);
      const at = `${day}T${String(h).padStart(2, "0")}:00:00.000Z`;
      const down = d === 1 && (h === 14 || h === 16);
      out.push({ at, target: "readyz", ok: !down });
    }
  }
  return out;
}

export interface Fired extends FiredAlert { at: string }

export interface MonView {
  reports: ErrorReport[];
  groups: ErrorGroup[];
  fired: Fired[];
}

/** Every report (demo source, then the log), the groups and the alerts
 * the current rules fire when the reports are replayed in time order. */
export function viewOf(log: readonly MonEvent[], asOf: string): MonView {
  const reports = [...seedReports(asOf),
    ...log.flatMap((e) => e.kind === "report" ? [e.report] : [])]
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const rules = rulesOf(log);
  const fired: Fired[] = [];
  reports.forEach((r, i) => {
    for (const f of evaluateAlerts(rules, reports.slice(0, i), r)) {
      fired.push({ ...f, at: r.at });
    }
  });
  return { reports, groups: groupReports(reports), fired };
}

export const uptimeOf = (asOf: string) => uptimeSummary(seedChecks(asOf));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];

/** "30 Nov" from an ISO time. */
export const dayText = (iso: string): string =>
  `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1] ?? ""}`;

/** The IT manager's inbox rows, one for each alert fired. */
export function monNotes(me: string, fired: readonly Fired[])
  : (HomeNotification & { href: string;
    ar: { title: string; text: string } })[] {
  return fired.map((f) => {
    const isNew = f.reason === "new";
    return { id: `monitor:${f.ruleId}:${f.fingerprint}:${f.at}`,
      assigneeId: me, read: false, level: "info",
      title: isNew ? "A new error was seen" : "An error is repeating",
      body: `Error ${f.fingerprint}: ${f.total} so far. Open Error ` +
        "monitoring.",
      createdOn: { iso: f.at.slice(0, 10), display: dayText(f.at) },
      agoText: "Today",
      source: { kind: "request", id: f.fingerprint },
      target: "#/monitor", href: "#/monitor",
      ar: { title: isNew ? "ظهر خطأ جديد" : "خطأ يتكرر",
        text: `الخطأ ${f.fingerprint}: ${f.total} حتى الآن. افتح ` +
          "مراقبة الأخطاء." } };
  });
}
