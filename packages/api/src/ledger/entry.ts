import {
  periodOf,
  placePosting,
  type PlacementKind,
  type PeriodStatus,
} from "@payroll/engine";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import { actionsOn, logAction } from "./actions";
import { assertBillReversible, markBillReversed } from "./bill-link";
import type { Stamp } from "./grants";
import { insertJournal, lockHead } from "./journal-post";
import { insertReversal, loadJournal } from "./journal-reverse";
import type {
  JournalIn,
  JournalWriter,
  PostedJournal,
} from "./journal-types";
import { findPostException, useException } from "./lock-exceptions";
import { statusLookup } from "./periods";
import {
  assertGrant,
  assertStepUp,
  loadPrincipal,
  type Principal,
} from "./principal";
import type { CompanyKey } from "../crypto/keyring";

/** What the caller decides; the date and the origin are decided here. */
export type EntryBody = Omit<JournalIn, "postingDate" | "originalPeriod" |
  "origin" | "preparedBy" | "signedOffBy">;

export type ManualContent =
  | { kind: "entry"; journal: EntryBody }
  | { kind: "reversal"; entityId: string; journalId: string;
    memo?: string | null };

const SUBJECT = "manual-journal";

/** The hash a prepare and its sign-off both carry, so they bind. */
export const contentHash = (c: ManualContent): string =>
  sha256Hex(canonicalJson(c));

function writer(p: Principal, s: Stamp, key?: CompanyKey): JournalWriter {
  return { companyId: p.companyId, userId: p.userId, at: s.at,
    newId: s.newId, ...(key === undefined ? {} : { key }) };
}

function entityOf(c: ManualContent): string {
  return c.kind === "entry" ? c.journal.entityId : c.entityId;
}

export async function place(tx: Db, p: Principal, s: Stamp,
  kind: PlacementKind,
  date: string, subjectRef: string): Promise<{ postingDate: string;
  originalPeriod: string | null; exceptionId: string | null }> {
  const key = periodOf(date);
  const statusOf = await statusLookup(tx, p.companyId, p.entityId, key);
  const exceptionId = await findPostException(tx, p, s.at, key, subjectRef);
  const where = placePosting({ kind, date, statusOf,
    hasException: exceptionId !== null,
    closePeriodHolder: p.grants.has("close-period") });
  const here = where.originalPeriod === null;
  const locked: PeriodStatus = statusOf(key);
  // The exception is spent only when it was what let the post land.
  const needed = here && locked !== "open" && !(kind === "manual"
    && locked === "soft-closed" && p.grants.has("close-period"));
  return { ...where, exceptionId: needed ? exceptionId : null };
}

/**
 * A posting worker's journal from an event that already carries its
 * own sign-off (a pay run, a claim). Only a service user posts this
 * way; a late event in a locked month moves to the next open month and
 * is tagged with the month it belonged to.
 */
export async function postSystemJournal(tx: Db, p: Principal, s: Stamp,
  j: EntryBody, key?: CompanyKey, people?: { preparedBy: string;
    signedOffBy: string }): Promise<PostedJournal> {
  if (!p.isService) {
    throw new CodedError("NOT_SERVICE_USER",
      "Only the posting worker posts a system journal");
  }
  if (j.entityId !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this principal");
  }
  await lockHead(tx, p.companyId, p.entityId);
  const at = await place(tx, p, s, "system", j.entryDate, "-");
  const posted = await insertJournal(tx, writer(p, s, key), { ...j,
    origin: "system", postingDate: at.postingDate,
    originalPeriod: at.originalPeriod, ...(people ?? {}) });
  if (at.exceptionId !== null) {
    await useException(tx, p, s, at.exceptionId, posted.id);
  }
  return posted;
}

/** A posting worker's reversal of one of its own journals. */
export async function reverseSystemJournal(tx: Db, p: Principal, s: Stamp,
  journalId: string, memo?: string | null): Promise<PostedJournal> {
  if (!p.isService) {
    throw new CodedError("NOT_SERVICE_USER",
      "Only the posting worker posts a system journal");
  }
  await lockHead(tx, p.companyId, p.entityId);
  const { header } = await loadJournal(tx, p.companyId, journalId);
  if (header.entity_id !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this principal");
  }
  const at = await place(tx, p, s, "reversal", header.posting_date,
    journalId);
  const posted = await insertReversal(tx, writer(p, s), journalId,
    { origin: "system", postingDate: at.postingDate,
      originalPeriod: at.originalPeriod, memo: memo ?? null });
  if (at.exceptionId !== null) {
    await useException(tx, p, s, at.exceptionId, posted.id);
  }
  return posted;
}

/** Step one of a journal written by hand: a person prepares it. */
export async function prepareManual(tx: Db, p: Principal, s: Stamp,
  c: ManualContent): Promise<string> {
  assertGrant(p, "prepare");
  if (entityOf(c) !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this principal");
  }
  const ticket = s.newId();
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: ticket, action: "prepare",
    userId: p.userId, contentHash: contentHash(c), at: s.at,
    newId: s.newId });
  return ticket;
}

/** Step two: a different person signs off exactly what was prepared. */
export async function signOffManual(tx: Db, p: Principal, s: Stamp,
  ticket: string, c: ManualContent): Promise<void> {
  assertGrant(p, "approve");
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: ticket, action: "sign-off",
    userId: p.userId, contentHash: contentHash(c), at: s.at,
    newId: s.newId });
}

/**
 * Step three: someone holding the post grant, in a step-up session,
 * books it. Both earlier people must still hold their grants; the
 * content must be what both of them saw; a ticket books once.
 */
export async function postManual(tx: Db, p: Principal, s: Stamp,
  ticket: string, c: ManualContent, key?: CompanyKey)
  : Promise<PostedJournal> {
  assertGrant(p, "post");
  assertStepUp(p);
  if (entityOf(c) !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this principal");
  }
  await lockHead(tx, p.companyId, p.entityId);
  const hash = contentHash(c);
  const done = await actionsOn(tx, p.companyId, SUBJECT, ticket);
  const maker = done.find((a) => a.action === "prepare"
    && a.bound_hash === hash);
  const signer = done.find((a) => a.action === "sign-off"
    && a.bound_hash === hash);
  if (maker === undefined || signer === undefined) {
    throw new CodedError("NOT_SIGNED_OFF",
      "This was not prepared and signed off in this form");
  }
  const now = { companyId: p.companyId, entityId: p.entityId, mfa: false,
    now: s.at };
  const made = await loadPrincipal(tx, { ...now, userId: maker.user_id });
  const signed = await loadPrincipal(tx, { ...now, userId: signer.user_id });
  assertGrant(made, "prepare");
  assertGrant(signed, "approve");
  const people = { preparedBy: maker.user_id, signedOffBy: signer.user_id };
  let posted: PostedJournal;
  let exceptionId: string | null;
  if (c.kind === "entry") {
    const at = await place(tx, p, s, "manual", c.journal.entryDate,
      `${c.journal.sourceType}:${c.journal.sourceId}`);
    exceptionId = at.exceptionId;
    posted = await insertJournal(tx, writer(p, s, key), { ...c.journal,
      origin: "manual", postingDate: at.postingDate,
      originalPeriod: at.originalPeriod, ...people });
  } else {
    const { header } = await loadJournal(tx, p.companyId, c.journalId);
    if (header.entity_id !== p.entityId) {
      throw new CodedError("ENTITY_MISMATCH", "Wrong entity");
    }
    await assertBillReversible(tx, p.companyId, c.journalId);
    const at = await place(tx, p, s, "reversal", header.posting_date,
      c.journalId);
    exceptionId = at.exceptionId;
    posted = await insertReversal(tx, writer(p, s), c.journalId,
      { origin: "manual", postingDate: at.postingDate,
        originalPeriod: at.originalPeriod, memo: c.memo ?? null,
        ...people });
    await markBillReversed(tx, p, s, c.journalId);
  }
  if (exceptionId !== null) {
    await useException(tx, p, s, exceptionId, posted.id);
  }
  await logAction(tx, { companyId: p.companyId, entityId: p.entityId,
    subjectType: SUBJECT, subjectId: ticket, action: "post",
    userId: p.userId, contentHash: hash, journalId: posted.id, at: s.at,
    newId: s.newId });
  return posted;
}
