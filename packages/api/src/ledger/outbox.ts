import type {
  PostingEventInput,
  PostingEventType,
  PostingGroup,
  PostingTerm,
} from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { CompanyKey } from "../crypto/keyring";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";

/** The company data key (for the sealed outbox and journal detail). */
export async function companyKeyOf(tx: Db, deps: HandlerDeps,
  companyId: string): Promise<CompanyKey> {
  const [c] = await tx.query<{ dek_wrapped: string }>(
    "SELECT dek_wrapped FROM companies WHERE id = $1", [companyId]);
  if (c === undefined) {
    throw new CodedError("COMPANY_NOT_FOUND", "No such company");
  }
  return deps.keyring.companyKey(c.dek_wrapped, companyId);
}

type Terms = Record<string, string>;

/**
 * What an event carries, in wire form (amounts as decimal strings of
 * fils): totals by group, never a person. `detail` is the one place a
 * person appears (a reference, with amounts); it is sealed with the
 * payload and goes into the journal's sealed detail, nowhere else.
 */
export interface EventPayload {
  v: 1;
  groups: { department: string | null; headcount: number;
    terms: Terms; account?: string | null; taxCode?: string | null }[];
  detail?: { employees: { ref: string; terms: Terms }[] };
}

const termsOut = (t: Readonly<Partial<Record<PostingTerm, bigint>>>)
  : Terms => Object.fromEntries(Object.entries(t).map(([k, v]) =>
  [k, (v ?? 0n).toString()]));

export function payloadOf(groups: readonly PostingGroup[],
  detail?: { employees: { ref: string; terms: Terms }[] }): EventPayload {
  return { v: 1, groups: groups.map((g) => ({ department: g.department,
    headcount: g.headcount, terms: termsOut(g.terms),
    ...(g.account === undefined ? {} : { account: g.account }),
    ...(g.taxCode === undefined ? {} : { taxCode: g.taxCode }) })),
  ...(detail === undefined ? {} : { detail }) };
}

export function inputOf(event: PostingEventType, p: EventPayload)
  : PostingEventInput {
  return { event, groups: p.groups.map((g) => ({
    department: g.department, headcount: g.headcount,
    terms: Object.fromEntries(Object.entries(g.terms).map(([k, v]) =>
      [k, BigInt(v)])) as PostingGroup["terms"],
    ...(g.account === undefined ? {} : { account: g.account }),
    ...(g.taxCode === undefined ? {} : { taxCode: g.taxCode }) })) };
}

const aad = (companyId: string, id: string) =>
  `${companyId}:posting_events:payload_enc:${id}`;

export interface OutboxIn {
  companyId: string;
  entityId: string;
  sourceType: string;
  sourceId: string;
  revision: number;
  event: PostingEventType;
  entryDate: string;
  payload: EventPayload;
  /** The people behind the source event: its maker and its approver. */
  preparedBy: string;
  signedOffBy: string;
  at: string;
  newId: () => string;
}

/**
 * Writes one outbox row in the caller's transaction (the approving
 * module's own, so the row exists exactly when the approval does).
 * The same source and revision is written once: a repeat returns the
 * stored id and `inserted: false`.
 */
export async function writePostingEvent(tx: Db, key: CompanyKey,
  e: OutboxIn): Promise<{ id: string; inserted: boolean }> {
  const id = e.newId();
  const rows = await tx.query<{ id: string }>(
    `INSERT INTO posting_events (id, company_id, entity_id, source_type,
       source_id, revision, event, entry_date, payload_enc, prepared_by,
       signed_off_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     ON CONFLICT (company_id, source_type, source_id, revision) DO NOTHING
     RETURNING id`,
    [id, e.companyId, e.entityId, e.sourceType, e.sourceId, e.revision,
      e.event, e.entryDate,
      key.encrypt(aad(e.companyId, id), JSON.stringify(e.payload)),
      e.preparedBy, e.signedOffBy, e.at]);
  if (rows.length === 1) return { id, inserted: true };
  const [have] = await tx.query<{ id: string }>(
    `SELECT id FROM posting_events WHERE company_id = $1
       AND source_type = $2 AND source_id = $3 AND revision = $4`,
    [e.companyId, e.sourceType, e.sourceId, e.revision]);
  return { id: have!.id, inserted: false };
}

export function openPayload(key: CompanyKey, companyId: string,
  id: string, enc: string): EventPayload {
  return JSON.parse(key.decrypt(aad(companyId, id), enc)) as EventPayload;
}
