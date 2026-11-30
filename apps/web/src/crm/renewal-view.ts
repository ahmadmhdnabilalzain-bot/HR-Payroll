import type {
  CrmActivity, CrmOpportunity, CrmQuote, CrmRenewal,
} from "../api/contract";
import { daysBetween, nudgeSchedule, renewalStatus }
  from "@payroll/engine/crm";
import type { Crm } from "./useCrm";

/** Pure row builders for the renewal list and the nudge queue. */

export type RenewalStatus = ReturnType<typeof renewalStatus>;
export type Window = "all" | "overdue" | "30" | "60" | "90";

export interface RenewalRow {
  r: CrmRenewal;
  opp: CrmOpportunity | undefined;
  company: string;
  status: RenewalStatus;
  /** Days from today to the due date; negative when late. */
  days: number;
  /** Rule attachment kinds the original opportunity already holds. */
  held: string[];
  missing: string[];
}

export interface RenewalFilter {
  window: Window; owner: string; state: string;
}

export function renewalRows(crm: Crm): RenewalRow[] {
  const kinds = crm.tpl.renewal.attachKinds;
  return crm.w.renewals.map((r) => {
    const opp = crm.w.opps.find((o) => o.id === r.oppId);
    const co = crm.w.companies.find((c) => c.id === opp?.companyId);
    const have = new Set(crm.w.attachments
      .filter((a) => a.recordKind === "opportunity"
        && a.recordId === r.oppId).map((a) => a.kind));
    return {
      r, opp, company: co?.name ?? "",
      status: renewalStatus(r, crm.today),
      days: daysBetween(crm.today, r.dueOn),
      held: kinds.filter((k) => have.has(k)),
      missing: kinds.filter((k) => !have.has(k)),
    };
  }).sort((a, b) => a.r.dueOn.localeCompare(b.r.dueOn)
    || a.r.id.localeCompare(b.r.id));
}

const fits = (row: RenewalRow, w: Window): boolean => {
  if (w === "all") return true;
  if (row.r.state !== "open") return false;
  if (w === "overdue") return row.days < 0;
  return row.days >= 0 && row.days <= Number(w);
};

export function filterRenewals(rows: RenewalRow[],
  f: RenewalFilter): RenewalRow[] {
  return rows.filter((x) => fits(x, f.window)
    && (f.owner === "" || x.r.owner === f.owner)
    && (f.state === "" || x.r.state === f.state));
}

/** Counts of open items by how soon they fall due. */
export function dueCounts(rows: RenewalRow[]) {
  const open = rows.filter((x) => x.r.state === "open");
  const within = (n: number): number =>
    open.filter((x) => x.days >= 0 && x.days <= n).length;
  return { open: open.length, overdue: open.filter((x) => x.days < 0)
    .length, d30: within(30), d60: within(60), d90: within(90) };
}

export interface NudgeRow {
  q: CrmQuote;
  company: string;
  contact: string;
  why: string;
  due: boolean;
  n: number;
  nextOn: string | null;
}

/** Sent quotes with no answer, oldest sent first. */
export function nudgeRows(crm: Crm): NudgeRow[] {
  const rule = crm.tpl.nudge;
  return crm.w.quotes
    .filter((q) => q.state === "sent" && q.answeredOn === null)
    .map((q) => {
      const s = nudgeSchedule(q, rule, crm.today);
      return {
        q, why: s.why, due: s.due, n: s.n, nextOn: s.nextOn,
        company: crm.w.companies.find((c) => c.id === q.companyId)
          ?.name ?? "",
        contact: crm.w.contacts.find((c) => c.id === q.contactId)
          ?.name ?? "",
      };
    })
    .sort((a, b) => (a.q.sentOn ?? "").localeCompare(b.q.sentOn ?? "")
      || a.q.id.localeCompare(b.q.id));
}

/** Where a record's page is, for linking a task to its record. */
export function recordHref(a: CrmActivity): string {
  const at = a.recordKind;
  if (at === "opportunity") return `#/crm/opportunities/${a.recordId}`;
  if (at === "quote") return `#/crm/quotes/${a.recordId}`;
  if (at === "renewal") return "#/crm/renewals";
  return `#/crm/${at === "company" ? "companies" : at + "s"}/${a.recordId}`;
}
