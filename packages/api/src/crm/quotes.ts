import type {
  CrmQuote,
  CrmQuoteLine,
  CrmQuoteVersion,
  CrmQuoteView,
} from "@payroll/contract";
import {
  nudgeSchedule,
  quoteRoute,
  quoteTotals,
  quoteValidUntil,
  signOffCheck,
} from "@payroll/engine/crm";
import { CodedError } from "../coded-error";
import { assertOwns, assertWriter } from "./access";
import { record, type Cx } from "./cx";
import { attachmentKinds, checkOffer, insertActivity } from "./records";
import type { SalesPort } from "./ports";
import { loadCompany, loadOpp, loadQuote, QUOTE_COLS } from "./rows";

interface LineIn { offerType: string; description: string;
  qtyMilli: number; unit: number; discountBp: number }

const state = (why: string) => new CodedError("CRM_QUOTE_STATE", why);

/** Totals worked by the engine, never taken from a client. */
function totalsOf(lines: readonly CrmQuoteLine[], vatPercent: number) {
  try {
    return quoteTotals(lines, vatPercent);
  } catch (e) {
    if (e instanceof RangeError) {
      throw new CodedError("CRM_TOTAL_TOO_LARGE",
        "The quotation total is too large");
    }
    throw e;
  }
}

export async function vatOf(c: Cx, id: string): Promise<number> {
  const [r] = await c.tx.query<{ v: number }>(
    `SELECT vat_percent AS v FROM crm_quotes WHERE company_id = $1
       AND id = $2`, [c.companyId, id]);
  return r?.v ?? c.tpl.quote.vatPercent;
}

export async function quoteView(c: Cx, q: CrmQuote)
  : Promise<CrmQuoteView> {
  return { ...q, totals: totalsOf(q.current.lines, await vatOf(c, q.id)) };
}

export async function listQuotes(c: Cx): Promise<CrmQuoteView[]> {
  const rows = await c.tx.query<CrmQuote & { vat: number }>(
    `SELECT ${QUOTE_COLS}, vat_percent AS vat FROM crm_quotes
     WHERE company_id = $1 ORDER BY created_at DESC, id LIMIT 500`,
    [c.companyId]);
  return rows.map(({ vat, ...q }) => ({ ...q,
    totals: totalsOf(q.current.lines, vat) }));
}

export async function getQuote(c: Cx, id: string) {
  return quoteView(c, await loadQuote(c.tx, c.companyId, id));
}

function version(c: Cx, n: number, lines: LineIn[], note: string)
  : CrmQuoteVersion {
  lines.forEach((l) => checkOffer(c, l.offerType));
  return { n, validUntil: quoteValidUntil(c.today,
    c.tpl.quote.validityDays), by: c.userId, on: c.today, note,
  lines: lines.map((l) => ({ id: c.newId(), ...l })) };
}

const routeOf = (c: Cx, total: number) =>
  quoteRoute(total, c.tpl.quote.tiers);

export async function createQuote(c: Cx, i: { oppId: string;
  lines: LineIn[]; note: string }): Promise<CrmQuoteView> {
  assertWriter(c.who);
  const opp = await loadOpp(c.tx, c.companyId, i.oppId);
  assertOwns(c.who, opp.owner);
  const stage = c.tpl.stages.find((s) => s.id === opp.stage);
  if (stage?.kind === "lost") {
    throw new CodedError("CRM_OPP_CLOSED", "This opportunity was lost");
  }
  const v = version(c, 1, i.lines, i.note);
  const vat = c.tpl.quote.vatPercent;
  const t = totalsOf(v.lines, vat);
  const [s] = await c.tx.query<{ n: number }>(
    `INSERT INTO crm_settings (company_id, template_id, quote_seq,
       updated_at) VALUES ($1, 'generic', 1, $2)
     ON CONFLICT (company_id) DO UPDATE
       SET quote_seq = crm_settings.quote_seq + 1
     RETURNING quote_seq AS n`, [c.companyId, c.at]);
  const id = c.newId();
  const ref = `Q-${String(s!.n).padStart(4, "0")}`;
  await c.tx.query(
    `INSERT INTO crm_quotes (id, company_id, ref, opp_id, crm_company_id,
       contact_id, current_version, vat_percent, history, state, by_user,
       on_day, needs, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, '[]', 'draft', $9,
       $10, $11, $12)`,
    [id, c.companyId, ref, opp.id, opp.companyId, opp.contactId,
      JSON.stringify(v), vat, c.userId, c.today, routeOf(c, t.total),
      c.at]);
  await record(c, "quote-created", "quote", id, `Quotation ${ref} drafted`);
  return getQuote(c, id);
}

export async function reviseQuote(c: Cx, id: string, i: {
  lines: LineIn[]; note: string }): Promise<CrmQuoteView> {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  if (!["draft", "declined", "signed-off", "sent"].includes(q.state)) {
    throw state("This quotation cannot be revised now");
  }
  const v = version(c, q.current.n + 1, i.lines, i.note);
  const t = totalsOf(v.lines, await vatOf(c, id));
  await c.tx.query(
    `UPDATE crm_quotes SET current_version = $3::jsonb, history = $4::jsonb,
       state = 'draft', submitted_by = NULL, decided_by = NULL,
       decided_on = NULL, decide_reason = '', sent_on = NULL,
       answered_on = NULL, nudges = '[]', needs = $5
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, JSON.stringify(v),
      JSON.stringify([...q.history, q.current]), routeOf(c, t.total)]);
  await record(c, "quote-revised", "quote", id,
    `Version ${v.n} of ${q.ref}`);
  return getQuote(c, id);
}

export async function submitQuote(c: Cx, id: string): Promise<CrmQuoteView> {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  if (q.state !== "draft") throw state("Only a draft is submitted");
  const t = totalsOf(q.current.lines, await vatOf(c, id));
  const needs = routeOf(c, t.total);
  // Below the first tier no second person is needed: it is signed off.
  const next = needs === null ? "signed-off" : "waiting";
  await c.tx.query(
    `UPDATE crm_quotes SET state = $3, needs = $4, submitted_by = $5,
       decided_by = $6, decided_on = $7 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, next, needs, c.userId,
      needs === null ? c.userId : null, needs === null ? c.today : null]);
  await record(c, "quote-submitted", "quote", id,
    needs === null ? `${q.ref} needs no sign off`
      : `${q.ref} waits for ${needs === "gm" ? "the general manager"
        : "a sales manager"}`);
  return getQuote(c, id);
}

/** The engine's rule: never the maker; the role must fit the amount. */
function checkSigner(c: Cx, q: CrmQuote): void {
  if (q.state !== "waiting") throw state("This quotation is not waiting");
  const r = signOffCheck({ needs: q.needs, maker: q.submittedBy ?? q.by,
    signer: c.userId, signerRole: c.who.seat,
    signerIsGm: c.who.isGm });
  if (!r.ok) {
    throw r.why === "own"
      ? new CodedError("CRM_SIGN_OWN", "You cannot sign off your own work")
      : r.why === "none" ? new CodedError("CRM_NO_SEAT", "No CRM seat")
      : new CodedError("CRM_SIGN_ROLE",
        "Your seat cannot sign off a quotation of this amount");
  }
  if (q.by === c.userId) {
    throw new CodedError("CRM_SIGN_OWN",
      "You cannot sign off your own work");
  }
}

export async function signOffQuote(c: Cx, id: string, decline: string | null)
  : Promise<CrmQuoteView> {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  checkSigner(c, q);
  await c.tx.query(
    `UPDATE crm_quotes SET state = $3, decided_by = $4, decided_on = $5,
       decide_reason = $6 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, decline === null ? "signed-off" : "declined",
      c.userId, c.today, decline ?? ""]);
  await record(c, decline === null ? "quote-signed-off" : "quote-declined",
    "quote", id, decline === null ? `${q.ref} signed off`
      : `${q.ref} declined`);
  return getQuote(c, id);
}

export async function sendQuote(c: Cx, id: string): Promise<CrmQuoteView> {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  if (q.state !== "signed-off") {
    throw state("Only a signed off quotation is sent");
  }
  const have = await attachmentKinds(c, "quote", id);
  const miss = c.tpl.quote.sendRequires.filter((k) => !have.includes(k));
  if (miss.length > 0) {
    throw new CodedError("CRM_QUOTE_NEEDS_FILES",
      `Before sending the quotation needs: ${miss.join(", ")}`);
  }
  await c.tx.query(
    `UPDATE crm_quotes SET state = 'sent', sent_on = $3
     WHERE company_id = $1 AND id = $2`, [c.companyId, id, c.today]);
  await record(c, "quote-sent", "quote", id, `${q.ref} marked as sent`);
  return getQuote(c, id);
}

export async function answerQuote(c: Cx, id: string,
  outcome: "accepted" | "rejected"): Promise<CrmQuoteView> {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  if (q.state !== "sent") throw state("Only a sent quotation is answered");
  await c.tx.query(
    `UPDATE crm_quotes SET state = $3, answered_on = $4
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, outcome, c.today]);
  await record(c, `quote-${outcome}`, "quote", id,
    `${q.ref} ${outcome} by the client`);
  return getQuote(c, id);
}

/** Customer and sales invoice DRAFT through the sales port. */
export async function convertQuote(c: Cx, port: SalesPort, id: string,
  customerName: string | undefined) {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  if (q.state !== "accepted") {
    throw state("Only an accepted quotation is converted");
  }
  const opp = await loadOpp(c.tx, c.companyId, q.oppId);
  const co = q.companyId === null ? null
    : await loadCompany(c.tx, c.companyId, q.companyId);
  const name = customerName ?? co?.name ?? opp.name;
  const { customerId } = await port.createCustomer(c.tx, {
    companyId: c.companyId, crmCompanyId: co?.id ?? null, name,
    trn: co?.trn ?? "", by: c.userId, at: c.at, newId: c.newId });
  const t = totalsOf(q.current.lines, await vatOf(c, id));
  const { draftId } = await port.createInvoiceDraft(c.tx, {
    companyId: c.companyId, quoteId: id, quoteRef: q.ref, customerId,
    customerName: name, net: t.net, vat: t.vat, total: t.total,
    lines: q.current.lines.map((l, k) => ({ description: l.description,
      qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp,
      net: t.lines[k]!.net })),
    by: c.userId, at: c.at, day: c.today, newId: c.newId });
  if (co !== null && co.customerId === null) {
    await c.tx.query(
      `UPDATE crm_companies SET customer_id = $3
       WHERE company_id = $1 AND id = $2`, [c.companyId, co.id, customerId]);
  }
  await c.tx.query(
    `UPDATE crm_quotes SET state = 'converted', customer_id = $3,
       invoice_draft_id = $4 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, customerId, draftId]);
  await record(c, "quote-converted", "quote", id,
    `${q.ref} became a customer and an invoice draft`);
  return { quote: await getQuote(c, id), customerId,
    invoiceDraftId: draftId, via: port.name };
}

/**
 * The engine decides whether a nudge is due. When it is, it is logged
 * on the quotation with a follow-up task for its maker. Nothing is
 * sent: the contact attempt is recorded as a `demo-channel` line only.
 */
export async function nudgeQuote(c: Cx, id: string) {
  const q = await loadQuote(c.tx, c.companyId, id, true);
  assertOwns(c.who, q.by);
  const s = nudgeSchedule(q, c.tpl.nudge, c.today);
  if (!s.due) {
    return { nudged: false, n: s.n, nextOn: s.nextOn, why: s.why,
      channel: "demo-channel" as const, quote: await getQuote(c, id) };
  }
  await c.tx.query(
    `UPDATE crm_quotes SET nudges = $3::jsonb
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, JSON.stringify([...q.nudges, c.today])]);
  const task = c.tpl.activityTypes.find((t) => t.kind === "task");
  if (task !== undefined) {
    await insertActivity(c, { type: task.id, kind: "task",
      subject: `Follow up quotation ${q.ref}`, note: "",
      recordKind: "quote", recordId: id, owner: q.by, due: c.today,
      origin: "nudge" });
  }
  await record(c, "quote-nudged", "quote", id,
    `Nudge ${s.n + 1} for ${q.ref} logged on the Demo channel; ` +
    "nothing was sent");
  const after = nudgeSchedule({ ...q, nudges: [...q.nudges, c.today] },
    c.tpl.nudge, c.today);
  return { nudged: true, n: s.n + 1, nextOn: after.nextOn, why: s.why,
    channel: "demo-channel" as const, quote: await getQuote(c, id) };
}
