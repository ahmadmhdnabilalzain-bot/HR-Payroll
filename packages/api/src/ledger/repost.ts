import type { CompanyKey } from "../crypto/keyring";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { appendAudit } from "../audit/audit";
import type { Stamp } from "./grants";
import { lockHead } from "./journal-post";
import { openPayload, writePostingEvent } from "./outbox";
import { assertGrant, assertStepUp, type Principal } from "./principal";

/**
 * The rerun entry point (spec 3.6): writes the next revision of an
 * event already posted, with the same amounts and the same people (the
 * source's own sign-off stands). The posting command then reverses the
 * journal of the revision it replaces and posts its own, under the rule
 * in force now: the way to repost after a rule was corrected. Needs the
 * post grant and a step-up session.
 */
export async function requestRepost(tx: Db, key: CompanyKey,
  p: Principal, s: Stamp, sourceType: string, sourceId: string)
  : Promise<{ revision: number; eventId: string }> {
  assertGrant(p, "post");
  assertStepUp(p);
  await lockHead(tx, p.companyId, p.entityId);
  const [top] = await tx.query<{ id: string; revision: number;
    event: "pay-run" | "final-settlement"; entry_date: string;
    payload_enc: string; prepared_by: string; signed_off_by: string;
    posted: boolean }>(
    `SELECT e.id, e.revision, e.event, e.entry_date, e.payload_enc,
       e.prepared_by, e.signed_off_by, EXISTS (SELECT 1
         FROM posting_journals j WHERE j.company_id = e.company_id
           AND j.event_id = e.id) AS posted
     FROM posting_events e WHERE e.company_id = $1 AND e.entity_id = $2
       AND e.source_type = $3 AND e.source_id = $4
     ORDER BY e.revision DESC LIMIT 1`,
    [p.companyId, p.entityId, sourceType, sourceId]);
  if (top === undefined) {
    throw new CodedError("JOURNAL_NOT_FOUND", "No such source event");
  }
  if (!top.posted) {
    throw new CodedError("NOT_SIGNED_OFF",
      "The latest revision is not posted yet");
  }
  const payload = openPayload(key, p.companyId, top.id, top.payload_enc);
  const w = await writePostingEvent(tx, key, { companyId: p.companyId,
    entityId: p.entityId, sourceType, sourceId,
    revision: top.revision + 1, event: top.event,
    entryDate: top.entry_date, payload, preparedBy: top.prepared_by,
    signedOffBy: top.signed_off_by, at: s.at, newId: s.newId });
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "ledger.repost-requested",
    entityType: "ledger-entity", entityId: p.entityId, data: {} });
  return { revision: top.revision + 1, eventId: w.id };
}
