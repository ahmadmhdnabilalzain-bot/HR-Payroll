import type {
  CrmActivity,
  CrmActivityCreate,
  CrmAttachment,
  CrmCompany,
  CrmContact,
  CrmEvent,
  CrmLead,
  CrmLeadCreate,
  CrmLeadUpdate,
} from "@payroll/contract";
import { CodedError } from "../coded-error";
import { assertOwns, assertWriter, ownerFor } from "./access";
import { record, type Cx } from "./cx";
import {
  ACTIVITY_COLS,
  assertRecord,
  ATTACH_COLS,
  COMPANY_COLS,
  CONTACT_COLS,
  EVENT_COLS,
  LEAD_COLS,
  loadActivity,
  loadCompany,
  loadContact,
  loadLead,
} from "./rows";

const unknown = (what: string) =>
  new CodedError("CRM_UNKNOWN_CODE", `Unknown ${what} for this template`);

/** Custom values may only use the template's field keys. */
export function checkValues(c: Cx, values: Record<string, unknown>): void {
  const keys = new Set(c.tpl.fields.map((f) => f.key));
  for (const k of Object.keys(values)) {
    if (!keys.has(k)) throw unknown("field");
  }
}

export function checkOffer(c: Cx, offerType: string): void {
  if (!c.tpl.offerTypes.some((o) => o.id === offerType)) {
    throw unknown("offer type");
  }
}

/* ------------------------------ leads ------------------------------ */

export async function listLeads(c: Cx, q: { state?: string | undefined;
  owner?: string | undefined }): Promise<CrmLead[]> {
  return c.tx.query<CrmLead>(
    `SELECT ${LEAD_COLS} FROM crm_leads WHERE company_id = $1
       AND ($2::text IS NULL OR state = $2)
       AND ($3::uuid IS NULL OR owner = $3)
     ORDER BY on_day DESC, id LIMIT 500`,
    [c.companyId, q.state ?? null, q.owner ?? null]);
}

export async function createLead(c: Cx, i: CrmLeadCreate)
  : Promise<CrmLead> {
  assertWriter(c.who);
  if (!c.tpl.leadSources.some((s) => s.id === i.source)) {
    throw unknown("lead source");
  }
  checkOffer(c, i.offerType);
  checkValues(c, i.values);
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_leads (id, company_id, name, contact_name, email,
       phone, source, offer_type, state, owner, on_day, field_values,
       note, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'new', $9, $10, $11::jsonb,
       $12, $13)`,
    [id, c.companyId, i.name, i.contactName, i.email, i.phone, i.source,
      i.offerType, ownerFor(c.who, i.owner), c.today,
      JSON.stringify(i.values), i.note, c.at]);
  await record(c, "lead-created", "lead", id, "Lead created");
  return loadLead(c.tx, c.companyId, id);
}

export async function updateLead(c: Cx, id: string, i: CrmLeadUpdate)
  : Promise<CrmLead> {
  const l = await loadLead(c.tx, c.companyId, id, true);
  assertOwns(c.who, l.owner);
  if (l.state === "converted") {
    throw new CodedError("CRM_LEAD_CLOSED", "This lead was converted");
  }
  if (i.source !== undefined &&
    !c.tpl.leadSources.some((s) => s.id === i.source)) {
    throw unknown("lead source");
  }
  if (i.offerType !== undefined) checkOffer(c, i.offerType);
  if (i.values !== undefined) checkValues(c, i.values);
  const state = i.state ?? l.state;
  const reason = i.reason ?? l.reason;
  if (state === "disqualified" &&
    !c.tpl.lostReasons.some((r) => r.id === reason)) {
    throw new CodedError("CRM_LOST_REASON_REQUIRED",
      "A disqualified lead needs one of the lost reasons");
  }
  const owner = i.owner === undefined ? l.owner
    : ownerFor(c.who, i.owner);
  await c.tx.query(
    `UPDATE crm_leads SET name = $3, contact_name = $4, email = $5,
       phone = $6, source = $7, offer_type = $8, state = $9, owner = $10,
       field_values = $11::jsonb, note = $12, reason = $13
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, i.name ?? l.name, i.contactName ?? l.contactName,
      i.email ?? l.email, i.phone ?? l.phone, i.source ?? l.source,
      i.offerType ?? l.offerType, state, owner,
      JSON.stringify(i.values ?? l.values), i.note ?? l.note,
      state === "disqualified" ? reason : ""]);
  await record(c, "lead-updated", "lead", id,
    state === l.state ? "Lead edited" : `Lead is now ${state}`);
  return loadLead(c.tx, c.companyId, id);
}

/* ------------------- companies and contacts ------------------------ */

export const listCompanies = (c: Cx) => c.tx.query<CrmCompany>(
  `SELECT ${COMPANY_COLS} FROM crm_companies WHERE company_id = $1
   ORDER BY name, id LIMIT 500`, [c.companyId]);

export const listContacts = (c: Cx) => c.tx.query<CrmContact>(
  `SELECT ${CONTACT_COLS} FROM crm_contacts WHERE company_id = $1
   ORDER BY name, id LIMIT 500`, [c.companyId]);

export async function insertCompany(c: Cx, i: { name: string;
  nameAr: string; trn: string; city: string; owner: string }):
  Promise<string> {
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_companies (id, company_id, name, name_ar, trn, city,
       owner, on_day, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, c.companyId, i.name, i.nameAr, i.trn, i.city, i.owner, c.today,
      c.at]);
  await record(c, "company-created", "company", id, "Company created");
  return id;
}

export async function insertContact(c: Cx, i: { name: string;
  title: string; companyId: string | null; email: string; phone: string;
  owner: string }): Promise<string> {
  if (i.companyId !== null) await loadCompany(c.tx, c.companyId, i.companyId);
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_contacts (id, company_id, name, title,
       crm_company_id, email, phone, owner, on_day, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [id, c.companyId, i.name, i.title, i.companyId, i.email, i.phone,
      i.owner, c.today, c.at]);
  await record(c, "contact-created", "contact", id, "Contact created");
  return id;
}

export async function createCompany(c: Cx, i: { name: string;
  nameAr: string; trn: string; city: string; owner?: string | undefined })
  : Promise<CrmCompany> {
  assertWriter(c.who);
  const id = await insertCompany(c, { ...i,
    owner: ownerFor(c.who, i.owner) });
  return loadCompany(c.tx, c.companyId, id);
}

export async function updateCompany(c: Cx, id: string, i: Partial<{
  name: string; nameAr: string; trn: string; city: string;
  owner: string }>): Promise<CrmCompany> {
  const o = await loadCompany(c.tx, c.companyId, id, true);
  assertOwns(c.who, o.owner);
  const owner = i.owner === undefined ? o.owner : ownerFor(c.who, i.owner);
  await c.tx.query(
    `UPDATE crm_companies SET name = $3, name_ar = $4, trn = $5, city = $6,
       owner = $7 WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, i.name ?? o.name, i.nameAr ?? o.nameAr,
      i.trn ?? o.trn, i.city ?? o.city, owner]);
  await record(c, "company-updated", "company", id, "Company edited");
  return loadCompany(c.tx, c.companyId, id);
}

export async function createContact(c: Cx, i: { name: string;
  title: string; companyId: string | null; email: string; phone: string;
  owner?: string | undefined }): Promise<CrmContact> {
  assertWriter(c.who);
  const id = await insertContact(c, { ...i,
    owner: ownerFor(c.who, i.owner) });
  return loadContact(c.tx, c.companyId, id);
}

export async function updateContact(c: Cx, id: string, i: Partial<{
  name: string; title: string; companyId: string | null; email: string;
  phone: string; owner: string }>): Promise<CrmContact> {
  const o = await loadContact(c.tx, c.companyId, id, true);
  assertOwns(c.who, o.owner);
  const companyId = i.companyId === undefined ? o.companyId : i.companyId;
  if (companyId !== null) await loadCompany(c.tx, c.companyId, companyId);
  const owner = i.owner === undefined ? o.owner : ownerFor(c.who, i.owner);
  await c.tx.query(
    `UPDATE crm_contacts SET name = $3, title = $4, crm_company_id = $5,
       email = $6, phone = $7, owner = $8
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, i.name ?? o.name, i.title ?? o.title, companyId,
      i.email ?? o.email, i.phone ?? o.phone, owner]);
  await record(c, "contact-updated", "contact", id, "Contact edited");
  return loadContact(c.tx, c.companyId, id);
}

/* ---------------------------- activities --------------------------- */

export async function listActivities(c: Cx, q: { recordKind?: string |
  undefined; recordId?: string | undefined }): Promise<CrmActivity[]> {
  return c.tx.query<CrmActivity>(
    `SELECT ${ACTIVITY_COLS} FROM crm_activities WHERE company_id = $1
       AND ($2::text IS NULL OR record_kind = $2)
       AND ($3::uuid IS NULL OR record_id = $3)
     ORDER BY due NULLS LAST, id LIMIT 500`,
    [c.companyId, q.recordKind ?? null, q.recordId ?? null]);
}

export async function insertActivity(c: Cx, i: { type: string;
  kind: string; subject: string; note: string; recordKind: string;
  recordId: string; owner: string; due: string | null; origin: string })
  : Promise<string> {
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_activities (id, company_id, type, kind, subject, note,
       record_kind, record_id, owner, due, by_user, on_day, origin,
       created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [id, c.companyId, i.type, i.kind, i.subject, i.note, i.recordKind,
      i.recordId, i.owner, i.due, c.userId, c.today, i.origin, c.at]);
  await record(c, "activity-created", i.recordKind, i.recordId,
    `${i.kind === "note" ? "Note" : "Task"}: ${i.subject}`);
  return id;
}

export async function createActivity(c: Cx, i: CrmActivityCreate)
  : Promise<CrmActivity> {
  assertWriter(c.who);
  const t = c.tpl.activityTypes.find((x) => x.id === i.type);
  if (t === undefined) throw unknown("activity type");
  await assertRecord(c.tx, c.companyId, i.recordKind, i.recordId);
  const id = await insertActivity(c, { ...i, kind: t.kind,
    owner: ownerFor(c.who, i.owner), origin: "hand" });
  return loadActivity(c.tx, c.companyId, id);
}

export async function updateActivity(c: Cx, id: string, i: {
  subject?: string; note?: string; due?: string | null; owner?: string;
  done?: boolean }): Promise<CrmActivity> {
  const a = await loadActivity(c.tx, c.companyId, id, true);
  assertOwns(c.who, a.owner);
  const owner = i.owner === undefined ? a.owner : ownerFor(c.who, i.owner);
  const doneOn = i.done === undefined ? a.doneOn
    : i.done ? (a.doneOn ?? c.today) : null;
  const doneBy = i.done === undefined ? a.doneBy
    : i.done ? (a.doneBy ?? c.userId) : null;
  await c.tx.query(
    `UPDATE crm_activities SET subject = $3, note = $4, due = $5,
       owner = $6, done_on = $7, done_by = $8
     WHERE company_id = $1 AND id = $2`,
    [c.companyId, id, i.subject ?? a.subject, i.note ?? a.note,
      i.due === undefined ? a.due : i.due, owner, doneOn, doneBy]);
  await record(c, "activity-updated", a.recordKind, a.recordId,
    i.done === true ? `Done: ${a.subject}` : `Edited: ${a.subject}`);
  return loadActivity(c.tx, c.companyId, id);
}

/* ------------------- attachments and the timeline ------------------ */

export async function createAttachment(c: Cx, i: { kind: string;
  name: string; recordKind: CrmAttachment["recordKind"];
  recordId: string }): Promise<CrmAttachment> {
  assertWriter(c.who);
  if (!c.tpl.attachmentKinds.some((k) => k.id === i.kind)) {
    throw unknown("attachment kind");
  }
  await assertRecord(c.tx, c.companyId, i.recordKind, i.recordId);
  const id = c.newId();
  await c.tx.query(
    `INSERT INTO crm_attachments (id, company_id, kind, name, record_kind,
       record_id, by_user, on_day, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, c.companyId, i.kind, i.name, i.recordKind, i.recordId, c.userId,
      c.today, c.at]);
  await record(c, "attachment-added", i.recordKind, i.recordId,
    `Attached ${i.kind}: ${i.name}`);
  const [r] = await c.tx.query<CrmAttachment>(
    `SELECT ${ATTACH_COLS} FROM crm_attachments WHERE company_id = $1
       AND id = $2`, [c.companyId, id]);
  return r!;
}

export const listAttachments = (c: Cx, q: { recordKind?: string |
  undefined; recordId?: string | undefined }) => c.tx.query<CrmAttachment>(
  `SELECT ${ATTACH_COLS} FROM crm_attachments WHERE company_id = $1
     AND ($2::text IS NULL OR record_kind = $2)
     AND ($3::uuid IS NULL OR record_id = $3)
   ORDER BY created_at, id LIMIT 500`,
  [c.companyId, q.recordKind ?? null, q.recordId ?? null]);

export const listEvents = (c: Cx, q: { recordKind?: string | undefined;
  recordId?: string | undefined }) => c.tx.query<CrmEvent>(
  `SELECT ${EVENT_COLS} FROM crm_events WHERE company_id = $1
     AND ($2::text IS NULL OR record_kind = $2)
     AND ($3::uuid IS NULL OR record_id = $3)
   ORDER BY created_at, id LIMIT 500`,
  [c.companyId, q.recordKind ?? null, q.recordId ?? null]);

/** The attachment kinds a record holds (for the stage gate). */
export async function attachmentKinds(c: Cx, recordKind: string,
  recordId: string): Promise<string[]> {
  const rows = await c.tx.query<{ kind: string }>(
    `SELECT DISTINCT kind FROM crm_attachments WHERE company_id = $1
       AND record_kind = $2 AND record_id = $3`,
    [c.companyId, recordKind, recordId]);
  return rows.map((r) => r.kind);
}
