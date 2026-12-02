import { daysBetween } from "@payroll/engine";
import type {
  ExpiryBand,
  ExpiryBucket,
  ExpiryCounts,
  ExpiryKind,
  ExpiryRow,
  GovComment as DataComment,
  GovCounts,
  GovLetter,
  GovStatus,
  WaitingCounts,
  WaitingRow,
} from "../../demo/data/expiry-types";
import type { DemoData } from "../../demo/data/types";
import type {
  GovReply,
  Renewal,
  Upload,
} from "../../demo/expiry-state";
import { hrefOf } from "../../demo/route";
import { itemHref as itemPageHref } from "../../item/href";
import type { DemoState, Role } from "../../demo/state";
import { asSeat, seatOf, seesAllPapers, worksPapers, type Viewer }
  from "../../nav/seats";
import { personFor } from "../../demo/time-off";
import { letterRows, requestIsOpen, requestRows } from "../papers/model";
import { LETTER_KIND } from "../papers/words";
import { dayText } from "../words";
import {
  changeIsOpen,
  changeRows,
  ticketNeedsHr,
  ticketRows,
} from "../requests/model";

/**
 * bb6 selectors over the demo store, published for other screens
 * (apps/web/DEMO.md, "Expiries, government letters, Waiting on HR").
 * Each is the one source for its count: Home tiles, the reports, the
 * People pages and search read these, never their own filters.
 */

// Who --------------------------------------------------------------

/** HR works these lists; the GM sees one line ("HR is handling: N"). */
export const isHr = (who: Viewer): boolean =>
  asSeat(who).role === "hr" || worksPapers(asSeat(who).grants);
/** Reads every row (not only their own) but works none of them. */
export const seesAll = (who: Viewer): boolean => isHr(who) ||
  asSeat(who).role === "gm" || seesAllPapers(asSeat(who).grants);
export const isGm = (role: Role): boolean => role === "gm";

/** The HR people a letter or a renewal can be handed to. */
export function hrPeople(d: DemoData): string[] {
  const p = d.people.personas();
  return [...new Set([p.hrId, d.papers.queueOwnerId])];
}

// Seams ------------------------------------------------------------

export type ItemType = "expiry" | "gov-letter" | "request";

/**
 * SEAM (item1): the item page for a row. Until the shared item page
 * (`#/item/<type>/<id>`, `ItemLink`) is on this branch, each type opens
 * its own page here. Swap the body for `itemHref(type, id)` then.
 */
export function itemHref(type: ItemType, id: string, d?: DemoData,
  s?: DemoState): string {
  if (type !== "request") return itemPageHref(type, id);
  const row = d !== undefined && s !== undefined
    ? waitingOnHr(d, s).find((r) => r.id === id) : undefined;
  return row === undefined ? hrefOf("people", "papers", "waiting")
    : itemPageHref("request", row.id);
}

/** Where a queue row is worked on: its own list's record. */
export function sourceHref(r: WaitingRow): string {
  switch (r.type) {
    case "staff-request":
      return hrefOf("people", "papers", "requests", r.sourceId);
    case "letter-request":
      return hrefOf("people", "papers", "letters", r.sourceId);
    case "profile-change":
      return hrefOf("people", "requests", "changes", r.sourceId);
    case "help-desk":
      return hrefOf("people", "requests", "helpdesk", r.sourceId);
  }
}

const addDays = (iso: string, n: number): string => {
  const [y, m, dd] = iso.split("-").map(Number);
  const t = new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, (dd ?? 1) + n));
  return t.toISOString().slice(0, 10);
};

/**
 * SEAM (bb4): the renewal task, in the shape of bb4's shared task draft
 * (`task-assign`: title, assigneeId, assignerId, dueDate, linkedTo,
 * createdBy, createdOn, note). Until that slice is on this branch the
 * renewal keeps the task in the expiry slice (`renewals`); then
 * `startRenewal` also dispatches `{ type: "task-assign", draft }`.
 */
export function renewalTaskDraft(d: DemoData, s: DemoState,
  r: ExpiryRow) {
  const by = personFor(d, s.role);
  const today = d.expiry.asOf;
  const dueDate = r.daysLeft <= 10 ? addDays(today, 3)
    : addDays(r.expiresOn, -7);
  return { title: `Renew ${r.display.kind.toLowerCase()}: ` +
    r.holderName, assigneeId: d.papers.queueOwnerId, assignerId: by,
  dueDate, linkedTo: r.employeeId === null ? null
    : { type: "person" as const, id: r.employeeId },
  createdBy: by, createdOn: today,
  note: `${r.display.kind} ${r.display.when.toLowerCase()}.` };
}

/** The store entry a "Start renewal" click records. */
export function renewalDraft(d: DemoData, s: DemoState, r: ExpiryRow)
  : Omit<Renewal, "taskId"> {
  const t = renewalTaskDraft(d, s, r);
  return { rowId: r.id, by: t.createdBy, role: s.role, on: t.createdOn,
    assigneeId: t.assigneeId, dueDate: t.dueDate,
    notifiedId: r.employeeId };
}

// Expiry feed ------------------------------------------------------

export interface ExpiryView extends ExpiryRow {
  renewal: Renewal | null;
  upload: Upload | null;
}

/** expiryFeed(): every paper with an end date, with the demo's steps. */
export function expiryFeed(d: DemoData, s: DemoState): ExpiryView[] {
  return d.expiry.feed().map((r) => ({ ...renewedBy(d, s, r),
    renewal: s.renewals[r.id] ?? null,
    upload: s.expiryUploads[r.id] ?? null }));
}

/**
 * A paper whose PRO case closed carries the new end date the case wrote
 * back (LEDGER 24df): its date, days left and bucket follow. Nothing is
 * changed in the data; the demo's own record is laid over the row.
 */
function renewedBy(d: DemoData, s: DemoState, r: ExpiryRow): ExpiryRow {
  const w = s.proRenewed[r.id];
  if (w === undefined) return r;
  const daysLeft = daysBetween(d.expiry.asOf, w.expiresOn);
  const bucket = d.expiry.bucketOf(daysLeft);
  return { ...r, expiresOn: w.expiresOn, daysLeft, bucket,
    display: { ...r.display, expires: dayText(w.expiresOn, "en"),
      when: daysLeft === 0 ? "Expires today" : daysLeft > 0
        ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`
        : `Expired ${-daysLeft} ${daysLeft === -1 ? "day" : "days"} ago`,
      bucket: d.expiry.bucketWord[bucket] } };
}

/** The rows a role may see: HR and the GM all, anyone else their own. */
export function expiryFor(d: DemoData, s: DemoState): ExpiryView[] {
  const all = expiryFeed(d, s);
  if (seesAll(seatOf(s))) return all;
  const me = personFor(d, s.role);
  return all.filter((r) => r.employeeId === me);
}

/**
 * expiryCounts(): Expired / 30 / 60 / 90 days, by kind and by person.
 * A renewal started does not change a count: the paper still ends.
 */
export const expiryCounts = (d: DemoData): ExpiryCounts =>
  d.expiry.count(d.expiry.feed());

/** "Within 30 days" on Home and the panels: Expired plus 30 days. */
export const urgentCount = (c: ExpiryCounts): number =>
  c.byBucket.expired + c.byBucket["30"];

/**
 * The bands, one definition: Home's figures and the list's rows both
 * come from the feed through these (the count is the sum of the named
 * bands it covers; see demo-data wpe-expiry.ts).
 */
export const BANDS: readonly ExpiryBand[] = ["expired", "30", "60", "90",
  "due-30", "due-60"];

/** The number a band shows, from the feed's own counts. */
export const bandTotal = (d: DemoData, band: ExpiryBand): number =>
  d.expiry.bandCount(expiryCounts(d).byBucket, band);

/** The rows in a band, in the order given. */
export function inBandRows<T extends { bucket: ExpiryBucket }>(
  d: DemoData, band: ExpiryBand, rows: readonly T[]): T[] {
  return rows.filter((r) => d.expiry.inBand(band, r));
}

/** The route segment a band's list opens on. */
export const bandHref = (band: ExpiryBand): string =>
  hrefOf("people", "papers", "expiring", "band", band);

/** A band from a route segment, or undefined when it names none. */
export const bandOfRoute = (s: string | undefined): ExpiryBand | undefined =>
  BANDS.find((b) => b === s);

/** The tabs of the Documents expiring screen. */
export const TABS: readonly { id: string; label: string;
  kinds: readonly ExpiryKind[] }[] = [
  { id: "all", label: "All", kinds: [] },
  { id: "visas", label: "Visas", kinds: ["residence-visa"] },
  { id: "labour", label: "Labour cards", kinds: ["labour-card"] },
  { id: "eid", label: "Emirates IDs", kinds: ["emirates-id"] },
  { id: "passports", label: "Passports", kinds: ["passport"] },
  { id: "insurance", label: "Insurance", kinds: ["medical-insurance"] },
  { id: "licences", label: "Licences",
    kinds: ["trade-licence", "establishment-card"] },
  { id: "vehicles", label: "Vehicles",
    kinds: ["vehicle-registration", "vehicle-insurance"] },
];

export const inTab = (tab: string, r: ExpiryRow): boolean => {
  const t = TABS.find((x) => x.id === tab);
  return t === undefined || t.kinds.length === 0 || t.kinds.includes(r.kind);
};

// Government letters -----------------------------------------------

export interface GovComment {
  id: string;
  byId: string;
  on: string;
  text: string;
  /** Added in the demo (it can be removed). */
  isNew: boolean;
}

export interface GovView extends Omit<GovLetter, "comments"> {
  comments: GovComment[];
  reply: GovReply | null;
  overdue: boolean;
  dueWords: string;
}

const fromData = (l: GovLetter) => l.comments.map((c: DataComment,
  i: number): GovComment => ({ id: `${l.id}-c${i + 1}`, byId: c.byId,
  on: c.on, text: c.text, isNew: false }));

/** governmentLetters(): the register with the demo's steps, overdue
 * first. */
export function governmentLetters(d: DemoData, s: DemoState): GovView[] {
  const asOf = d.expiry.asOf;
  return d.expiry.govSort(d.expiry.govLetters().map((l): GovView => {
    const status: GovStatus = s.govStatus[l.id] ?? l.status;
    const x = { dueOn: l.dueOn, status };
    const open = status === "new" || status === "in-progress";
    return { ...l, status, ownerId: s.govOwner[l.id] ?? l.ownerId,
      comments: [...fromData(l), ...s.govComments.filter((c) =>
        c.letterId === l.id).map((c) => ({ id: c.id, byId: c.by,
        on: c.on, text: c.text, isNew: true }))],
      reply: s.govReplies[l.id] ?? null,
      overdue: open && l.dueOn < asOf, dueWords: d.expiry.govDueWords(x) };
  }));
}

/** governmentLetterCounts(): open, overdue, due today, by status. */
export const governmentLetterCounts = (d: DemoData, s: DemoState)
  : GovCounts => d.expiry.govCount(governmentLetters(d, s));

/** The statuses HR moves a letter through, in order. */
export const GOV_FLOW: readonly GovStatus[] = ["new", "in-progress",
  "replied", "closed"];

// Waiting on HR ----------------------------------------------------

/**
 * waitingOnHr(): one list across staff requests, profile changes,
 * help desk cases and letter requests, with the demo's steps (a thing
 * closed on its own page leaves this list). Overdue first. Needs
 * action, not a decision: it never feeds "Waiting for a decision".
 */
export function waitingOnHr(d: DemoData, s: DemoState): WaitingRow[] {
  const x = d.expiry;
  const changes = changeRows(d, s).filter(changeIsOpen);
  const reqs = requestRows(d, s).filter((r) => requestIsOpen(r) &&
    !(r.linksTo ?? "").startsWith("lt-") && !(r.kind === "profile-change"
      && changes.some((c) => c.employeeId === r.employeeId)));
  return x.waitingSort([
    ...reqs.map((r) => x.waitingRow("staff-request", r.id, r.title,
      r.employeeId, r.raisedOn)),
    ...changes.map((c) => x.waitingRow("profile-change", c.id,
      `Change: ${c.field}`, c.employeeId, c.raisedOn)),
    ...ticketRows(d, s).filter(ticketNeedsHr).map((t) =>
      x.waitingRow("help-desk", t.id, t.subject, t.employeeId,
        t.raisedOn)),
    ...letterRows(d, s).filter((l) => l.status === "for-signature").map((l) =>
      x.waitingRow("letter-request", l.id, LETTER_KIND[l.kind],
        l.employeeId, l.requestedOn)),
  ]);
}

export const waitingCounts = (d: DemoData, s: DemoState): WaitingCounts =>
  d.expiry.waitingCount(waitingOnHr(d, s));

/** The GM's one line: everything HR is handling on these three lists. */
export function hrHandling(d: DemoData, s: DemoState): number {
  const c = expiryCounts(d);
  return urgentCount(c) + governmentLetterCounts(d, s).open +
    waitingOnHr(d, s).length;
}
