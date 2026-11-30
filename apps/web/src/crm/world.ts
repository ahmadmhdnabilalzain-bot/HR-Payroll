import type {
  CrmActivity,
  CrmAttachment,
  CrmCompany,
  CrmContact,
  CrmEvent,
  CrmLead,
  CrmOpportunity,
  CrmQuote,
  CrmRecordKind,
  CrmRenewal,
  CrmTemplate,
} from "../api/contract";
import {
  forecast,
  forecastRows,
  nudgeSchedule,
  quoteTotals,
  renewalStatus,
  signOffCheck,
} from "@payroll/engine/crm";
import { crmAccess, type Seat } from "./access";
import type { CrmState, World } from "./model";
import {
  SEED_ACTIVITIES, SEED_ATTACHMENTS, SEED_COMPANIES, SEED_CONTACTS,
  SEED_EVENTS, SEED_LEADS, SEED_OPPS, SEED_QUOTES, SEED_RENEWALS,
} from "./seed";
import { resolveTemplate } from "./templates";

/** Seeded rows in front, a state row with the same id replacing its
 * seed row in place (an action on a seeded row copies it to state). */
function merge<T extends { id: string }>(seed: readonly T[],
  own: readonly T[]): T[] {
  const mine = new Map(own.map((r) => [r.id, r]));
  const seeded = new Set(seed.map((r) => r.id));
  return [...seed.map((r) => mine.get(r.id) ?? r),
    ...own.filter((r) => !seeded.has(r.id))];
}

/**
 * The seeded rows and the ones made in the demo, as one world. An open
 * renewal that was never started is dropped when its opportunity is no
 * longer in a won stage (it was moved out of won).
 */
export function world(s: CrmState): World {
  const tpl = resolveTemplate(s);
  const opps = merge(SEED_OPPS, s.opps);
  const won = new Set(tpl.stages.filter((x) => x.kind === "won")
    .map((x) => x.id));
  const stageOf = new Map(opps.map((o) => [o.id, o.stage]));
  const renewals = merge(SEED_RENEWALS, s.renewals).filter((r) =>
    r.state !== "open" || r.renewalOppId !== null ||
    won.has(stageOf.get(r.oppId) ?? ""));
  return { companies: merge(SEED_COMPANIES, s.companies),
    contacts: merge(SEED_CONTACTS, s.contacts),
    leads: merge(SEED_LEADS, s.leads), opps,
    activities: merge(SEED_ACTIVITIES, s.activities),
    quotes: merge(SEED_QUOTES, s.quotes), renewals,
    attachments: merge(SEED_ATTACHMENTS, s.attachments),
    events: merge(SEED_EVENTS, s.events) };
}

const by = <T extends { id: string }>(xs: readonly T[], id: string):
  T | undefined => xs.find((x) => x.id === id);

export const companyOf = (w: World, id: string | null):
  CrmCompany | undefined => id === null ? undefined : by(w.companies, id);
export const contactOf = (w: World, id: string | null):
  CrmContact | undefined => id === null ? undefined : by(w.contacts, id);
export const leadOf = (w: World, id: string): CrmLead | undefined =>
  by(w.leads, id);
export const oppOf = (w: World, id: string): CrmOpportunity | undefined =>
  by(w.opps, id);
export const quoteOf = (w: World, id: string): CrmQuote | undefined =>
  by(w.quotes, id);
export const renewalOf = (w: World, id: string): CrmRenewal | undefined =>
  by(w.renewals, id);
export const activityOf = (w: World, id: string):
  CrmActivity | undefined => by(w.activities, id);

/** Leads, optionally of one owner. */
export const leadsOf = (w: World, owner?: string): CrmLead[] =>
  owner === undefined ? w.leads : w.leads.filter((l) => l.owner === owner);

export const oppsInStage = (w: World, stage: string): CrmOpportunity[] =>
  w.opps.filter((o) => o.stage === stage);

export const quotesOfOpp = (w: World, oppId: string): CrmQuote[] =>
  w.quotes.filter((q) => q.oppId === oppId);

export const activitiesOf = (w: World, kind: CrmRecordKind, id: string):
  CrmActivity[] => w.activities.filter((a) => a.recordKind === kind &&
  a.recordId === id);

export const attachmentsOf = (w: World, kind: CrmRecordKind, id: string):
  CrmAttachment[] => w.attachments.filter((a) => a.recordKind === kind &&
  a.recordId === id);

/** A record's timeline events, newest first. */
export const eventsOf = (w: World, kind: CrmRecordKind, id: string):
  CrmEvent[] => w.events.filter((e) => e.recordKind === kind &&
  e.recordId === id).sort((a, b) => a.on === b.on ? (a.id < b.id ? 1 : -1)
  : (a.on < b.on ? 1 : -1));

/** Does the record exist? (the reducer checks before it attaches). */
export function recordExists(w: World, kind: CrmRecordKind, id: string):
  boolean {
  const list: Record<CrmRecordKind, readonly { id: string }[]> = {
    lead: w.leads, contact: w.contacts, company: w.companies,
    opportunity: w.opps, quote: w.quotes, renewal: w.renewals };
  return by(list[kind], id) !== undefined;
}

export const stageOfId = (tpl: CrmTemplate, id: string) =>
  tpl.stages.find((x) => x.id === id);

/** The totals of the version in force (fils); zero if it cannot add. */
export function quoteTotal(q: CrmQuote, tpl: CrmTemplate) {
  try {
    return quoteTotals(q.current.lines.map((l) => ({ id: l.id,
      qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })),
    tpl.quote.vatPercent);
  } catch {
    return { lines: [], subtotal: 0, discount: 0, net: 0, vat: 0,
      total: 0 };
  }
}

/** May this person sign off this waiting quotation? */
export function canSign(q: CrmQuote, me: string, seat: Seat): boolean {
  if (q.state !== "waiting" || q.by === me || q.submittedBy === me) {
    return false;
  }
  return signOffCheck({ needs: q.needs, maker: q.submittedBy ?? q.by,
    signer: me, signerRole: crmAccess(seat),
    signerIsGm: seat.role === "gm" }).ok;
}

/** Quotations this person is asked to sign off (never their own). */
export const quotesWaiting = (w: World, me: string, seat: Seat):
  CrmQuote[] => w.quotes.filter((q) => canSign(q, me, seat));

/** Quotations sent and unanswered that are due a nudge today. */
export function nudgeQueue(w: World, tpl: CrmTemplate, today: string):
  { quote: CrmQuote; n: number; nextOn: string | null }[] {
  const out: { quote: CrmQuote; n: number; nextOn: string | null }[] = [];
  for (const quote of w.quotes) {
    const r = nudgeSchedule(quote, tpl.nudge, today);
    if (r.due) out.push({ quote, n: r.n, nextOn: r.nextOn });
  }
  return out;
}

/** Open renewals whose reminder has started (reminder, due, overdue). */
export const renewalsDue = (w: World, today: string): CrmRenewal[] =>
  w.renewals.filter((r) => {
    const st = renewalStatus(r, today);
    return st === "reminder" || st === "due" || st === "overdue";
  });

/** Open activities of a person due today or earlier. */
export const activitiesDue = (w: World, me: string, today: string):
  CrmActivity[] => w.activities.filter((a) => a.owner === me &&
  a.doneOn === null && a.due !== null && a.due <= today);

const rowsIn = (w: World) => w.opps.map((o) => ({ id: o.id,
  stage: o.stage, value: o.value }));

/** The forecast by stage (engine), and the rows behind it. */
export const forecastOf = (w: World, tpl: CrmTemplate) =>
  forecast(rowsIn(w), tpl.stages);
export const forecastRowsOf = (w: World, tpl: CrmTemplate) =>
  forecastRows(rowsIn(w), tpl.stages);
