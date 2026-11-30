import type {
  CrmLeadConvert,
  CrmOpportunity,
  CrmOppCreate,
  CrmOppUpdate,
  CrmRenewal,
} from "@payroll/contract";
import { renewalDates, stageGate } from "@payroll/engine/crm";
import { CodedError } from "../coded-error";
import { assertOwns, assertWriter, ownerFor } from "./access";
import { record, type Cx } from "./cx";
import {
  attachmentKinds,
  checkOffer,
  checkValues,
  insertActivity,
  insertCompany,
  insertContact,
} from "./records";
import {
  loadCompany,
  loadContact,
  loadLead,
  loadOpp,
  OPP_COLS,
  RENEWAL_COLS,
} from "./rows";

const kindOf = (c: Cx, stage: string) =>
  c.tpl.stages.find((s) => s.id === stage)?.kind;

export async function listOpps(c: Cx, q: { state?: string | undefined;
  owner?: string | undefined }): Promise<CrmOpportunity[]> {
  return c.tx.query<CrmOpportunity>(
    `SELECT ${OPP_COLS} FROM crm_opportunities WHERE company_id = $1
       AND ($2::text IS NULL OR stage = $2)
       AND ($3::uuid IS NULL OR owner = $3)
     ORDER BY close_by, id LIMIT 500`,
    [c.companyId, q.state ?? null, q.owner ?? null]);
}

export async function renewalOf(c: Cx, oppId: string)
  : Promise<CrmRenewal | null> {
  const [r] = await c.tx.query<CrmRenewal>(
    `SELECT ${RENEWAL_COLS} FROM crm_renewals WHERE company_id = $1
       AND opp_id = $2`, [c.companyId, oppId]);
  return r ?? null;
}

export async function insertOpp(c: Cx, i: { name: string;
  companyId: string | null; contactId: string | null;
  leadId: string | null; offerType: string; stage: string; value: number;
  closeBy: string; owner: string; values: Record<string, unknown>;
  note: string; termMonths: number | null }): Promise<string> {
  if (i.companyId !== null) await loadCompany(c.tx, c.companyId, i.companyId);
  if (i.contactId !== null) await loadContact(c.tx, c.companyId, i.contactId);
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_opportunities (id, company_id, name, crm_company_id,
       contact_id, lead_id, offer_type, stage, value, close_by, owner,
       on_day, field_values, note, term_months, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12,
       $13::jsonb, $14, $15, $16)`,
    [id, c.companyId, i.name, i.companyId, i.contactId, i.leadId,
      i.offerType, i.stage, i.value, i.closeBy, i.owner, c.today,
      JSON.stringify(i.values), i.note, i.termMonths, c.at]);
  await record(c, "opportunity-created", "opportunity", id,
    `Opportunity opened in ${i.stage}`);
  return id;
}

export async function createOpp(c: Cx, i: CrmOppCreate)
  : Promise<CrmOpportunity> {
  assertWriter(c.who);
  checkOffer(c, i.offerType);
  checkValues(c, i.values);
  const stage = i.stage ?? c.tpl.stages[0]!.id;
  // A new opportunity opens in an open stage; closing is a move.
  if (kindOf(c, stage) !== "open") {
    throw new CodedError("CRM_STAGE_UNKNOWN",
      "A new opportunity opens in an open stage");
  }
  const id = await insertOpp(c, { ...i, stage, leadId: null,
    owner: ownerFor(c.who, i.owner) });
  return loadOpp(c.tx, c.companyId, id);
}

export async function updateOpp(c: Cx, id: string, i: CrmOppUpdate)
  : Promise<CrmOpportunity> {
  const o = await loadOpp(c.tx, c.companyId, id, true);
  assertOwns(c.who, o.owner);
  if (kindOf(c, o.stage) !== "open") {
    throw new CodedError("CRM_OPP_CLOSED", "This opportunity is closed");
  }
  if (i.offerType !== undefined) checkOffer(c, i.offerType);
  if (i.values !== undefined) checkValues(c, i.values);
  const companyId = i.companyId === undefined ? o.companyId : i.companyId;
  const contactId = i.contactId === undefined ? o.contactId : i.contactId;
  if (companyId !== null) await loadCompany(c.tx, c.companyId, companyId);
  if (contactId !== null) await loadContact(c.tx, c.companyId, contactId);
  const owner = i.owner === undefined ? o.owner : ownerFor(c.who, i.owner);
  await c.tx.query(
    `UPDATE crm_opportunities SET name = $3, crm_company_id = $4,
       contact_id = $5, offer_type = $6, value = $7, close_by = $8,
       field_values = $9::jsonb, note = $10, term_months = $11, owner = $12
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, i.name ?? o.name, companyId, contactId,
      i.offerType ?? o.offerType, i.value ?? o.value,
      i.closeBy ?? o.closeBy, JSON.stringify(i.values ?? o.values),
      i.note ?? o.note,
      i.termMonths === undefined ? o.termMonths : i.termMonths, owner]);
  await record(c, "opportunity-updated", "opportunity", id,
    "Opportunity edited");
  return loadOpp(c.tx, c.companyId, id);
}

/**
 * Moves an opportunity to a stage. The stage gate (the client's own
 * checklist of attachments and fields) must pass; a lost stage needs a
 * lost reason; a won stage makes the renewal when the renewal rule is
 * on and a term is known (the opportunity's own, else the rule's, else
 * the offer type's) with a reminder task for the owner.
 */
export async function moveOpp(c: Cx, id: string, stage: string,
  lostReason: string | undefined)
  : Promise<{ opportunity: CrmOpportunity; renewal: CrmRenewal | null }> {
  const o = await loadOpp(c.tx, c.companyId, id, true);
  assertOwns(c.who, o.owner);
  const to = c.tpl.stages.find((s) => s.id === stage);
  if (to === undefined) {
    throw new CodedError("CRM_STAGE_UNKNOWN", "No such stage");
  }
  if (kindOf(c, o.stage) !== "open") {
    throw new CodedError("CRM_OPP_CLOSED", "This opportunity is closed");
  }
  const gate = stageGate(c.tpl, stage, { values: o.values,
    attachmentKinds: await attachmentKinds(c, "opportunity", id) });
  if (!gate.ok) {
    const miss = [...gate.missingAttachments, ...gate.missingFields];
    throw new CodedError("CRM_STAGE_GATE",
      `Before this stage the record needs: ${miss.join(", ")}`);
  }
  const reasonOk = lostReason !== undefined &&
    c.tpl.lostReasons.some((r) => r.id === lostReason);
  if (to.kind === "lost" && !reasonOk) {
    throw new CodedError("CRM_LOST_REASON_REQUIRED",
      "A lost opportunity needs one of the lost reasons");
  }
  await c.tx.query(
    `UPDATE crm_opportunities SET stage = $3, lost_reason = $4,
       closed_on = $5 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, stage, to.kind === "lost" ? lostReason : "",
      to.kind === "open" ? null : c.today]);
  await record(c, `opportunity-${to.kind === "open" ? "moved"
    : to.kind}`, "opportunity", id, `Moved from ${o.stage} to ${stage}`);
  const renewal = to.kind === "won" ? await makeRenewal(c, o) : null;
  return { opportunity: await loadOpp(c.tx, c.companyId, id), renewal };
}

async function makeRenewal(c: Cx, o: CrmOpportunity)
  : Promise<CrmRenewal | null> {
  const rule = c.tpl.renewal;
  const term = o.termMonths ?? rule.termMonths ??
    c.tpl.offerTypes.find((t) => t.id === o.offerType)?.termMonths ?? null;
  if (!rule.enabled || term === null) return null;
  const d = renewalDates(c.today, term, rule.remindDaysBefore);
  const owner = rule.ownerRole === "sales_manager" &&
    c.who.seat === "manager" ? c.userId : o.owner;
  const rid = c.newId();
  await c.tx.query(
    `INSERT INTO crm_renewals (id, company_id, opp_id, due_on, remind_on,
       state, owner, on_day, created_at)
     VALUES ($1, $2, $3, $4, $5, 'open', $6, $7, $8)`,
    [rid, c.companyId, o.id, d.dueOn, d.remindOn, owner, c.today, c.at]);
  await record(c, "renewal-created", "renewal", rid,
    `Renewal due ${d.dueOn}, reminder ${d.remindOn}`);
  const task = c.tpl.activityTypes.find((t) => t.kind === "task");
  if (task !== undefined) {
    await insertActivity(c, { type: task.id, kind: "task",
      subject: `Renewal reminder: ${o.name}`, note: "",
      recordKind: "renewal", recordId: rid, owner, due: d.remindOn,
      origin: "renewal" });
  }
  return (await renewalOf(c, o.id))!;
}

/** Lead to company, contact and opportunity, in one step. */
export async function convertLead(c: Cx, id: string, i: CrmLeadConvert) {
  const l = await loadLead(c.tx, c.companyId, id, true);
  assertOwns(c.who, l.owner);
  if (l.state === "converted" || l.state === "disqualified") {
    throw new CodedError("CRM_LEAD_CLOSED",
      "This lead is already converted or disqualified");
  }
  const companyId = await insertCompany(c, { name: i.companyName ?? l.name,
    nameAr: "", trn: "", city: "", owner: l.owner });
  const contactId = await insertContact(c, { name: l.contactName || l.name,
    title: "", companyId, email: l.email, phone: l.phone, owner: l.owner });
  const oppId = await insertOpp(c, { name: i.opportunity.name ?? l.name,
    companyId, contactId, leadId: l.id, offerType: l.offerType,
    stage: c.tpl.stages[0]!.id, value: i.opportunity.value,
    closeBy: i.opportunity.closeBy, owner: l.owner, values: l.values,
    note: "", termMonths: i.opportunity.termMonths });
  await c.tx.query(
    `UPDATE crm_leads SET state = 'converted', crm_company_id = $3,
       contact_id = $4, opp_id = $5 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, companyId, contactId, oppId]);
  await record(c, "lead-converted", "lead", id, "Lead converted");
  return { lead: await loadLead(c.tx, c.companyId, id),
    company: await loadCompany(c.tx, c.companyId, companyId),
    contact: await loadContact(c.tx, c.companyId, contactId),
    opportunity: await loadOpp(c.tx, c.companyId, oppId) };
}
