import {
  otherPayAccrual,
  otherPayRelease,
  type OtherPayType,
} from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { asApi } from "./api-errors";
import { queueClearingStep } from "./file-clearing";
import { companyKeyOf, payloadOf, writePostingEvent } from "./outbox";
import { activeEntityCount, payrollEntity } from "./payroll-events";

/**
 * The posting side of Other payments (LEDGER 24ba), in the same pattern
 * as `queuePayRunPosting`: each step writes an outbox event in the
 * caller's own transaction and the worker posts it. Nothing here is a
 * payroll: its own events, never the pay run's.
 *
 * - the final sign-off queues the accrual (`other-payment`), or nothing
 *   when the money is already owed in salaries payable;
 * - the payment record queues the release (`other-payment-release`);
 * - the statement match queues the pay file's own `statement-match`.
 *
 * A company without a ledger entity posts nothing (by design). With
 * more than one active entity the step is refused by name.
 */
export interface OtherPayPosting {
  id: string;
  type: OtherPayType;
  /** Fils in the company currency, above zero. */
  amount: bigint;
  returnedLine: boolean;
  preparedBy: string;
  /** The person who gave the final sign-off. */
  signedOffBy: string;
}

async function entityOf(tx: Db, companyId: string): Promise<string | null> {
  if (await activeEntityCount(tx, companyId) > 1) {
    throw asApi(new CodedError("PAYROLL_ENTITY_AMBIGUOUS",
      "More than one ledger entity is active, so the entry has no " +
      "single place to post"));
  }
  return payrollEntity(tx, companyId);
}

/** The accrual on the final sign-off. True when an event was queued. */
export async function queueOtherPayAccrual(tx: Db, deps: HandlerDeps,
  companyId: string, p: OtherPayPosting, date: string, at: string)
  : Promise<boolean> {
  const event = otherPayAccrual(p, p.amount);
  const entityId = await entityOf(tx, companyId);
  if (event === null || entityId === null) return false;
  await writePostingEvent(tx, await companyKeyOf(tx, deps, companyId), {
    companyId, entityId, sourceType: "other-payment", sourceId: p.id,
    revision: 1, event: "other-payment", entryDate: date,
    payload: payloadOf(event.groups), preparedBy: p.preparedBy,
    signedOffBy: p.signedOffBy, at, newId: deps.newId });
  return true;
}

/** The release on payment. True when an event was queued. */
export async function queueOtherPayRelease(tx: Db, deps: HandlerDeps,
  companyId: string, p: OtherPayPosting, date: string, at: string)
  : Promise<boolean> {
  const entityId = await entityOf(tx, companyId);
  if (entityId === null) return false;
  const event = otherPayRelease(p, p.amount);
  await writePostingEvent(tx, await companyKeyOf(tx, deps, companyId), {
    companyId, entityId, sourceType: "other-payment-release",
    sourceId: p.id, revision: 1, event: "other-payment-release",
    entryDate: date, payload: payloadOf(event.groups),
    preparedBy: p.preparedBy, signedOffBy: p.signedOffBy, at,
    newId: deps.newId });
  return true;
}

/** The statement match: 1090 to the mode's cash side, once. */
export async function queueOtherPayStatement(tx: Db, deps: HandlerDeps,
  companyId: string, p: OtherPayPosting, date: string, at: string)
  : Promise<boolean> {
  try {
    return await queueClearingStep(tx, deps, companyId, {
      event: "statement-match", fileId: p.id, amount: p.amount, date,
      by: p.preparedBy, signedOffBy: p.signedOffBy }, at);
  } catch (e) {
    throw asApi(e);
  }
}
