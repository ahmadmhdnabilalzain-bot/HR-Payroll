import {
  clearingEvent,
  ledgerFils,
  type ClearingEvent,
} from "@payroll/engine";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { payloadOf, writePostingEvent, companyKeyOf } from "./outbox";
import { activeEntityCount, payrollEntity } from "./payroll-events";

/**
 * The pay file's two clearing steps (LEDGER 24bq): the file marked
 * paid (2110 to 1090) and the statement match (1090 to the mode's cash
 * side). Each is queued as an outbox event in the caller's own
 * transaction and posted by the worker like every other event; the
 * amount is the file's total, in fils, never a person's pay. A file's
 * step is queued once: the source is the file, the revision is 1.
 */
export interface ClearingStep {
  event: ClearingEvent;
  /** The pay file (or its run) the step belongs to. */
  fileId: string;
  /** The file's total in fils, above zero. */
  amount: bigint;
  /** YYYY-MM-DD: the day the step happened. */
  date: string;
  by: string;
  signedOffBy: string;
}

/** Queues a step. Returns false when the company has no ledger entity. */
export async function queueClearingStep(tx: Db, deps: HandlerDeps,
  companyId: string, step: ClearingStep, at: string): Promise<boolean> {
  if (step.amount <= 0n) {
    throw new CodedError("CLEARING_AMOUNT",
      "A clearing step needs an amount above zero");
  }
  if (await activeEntityCount(tx, companyId) > 1) {
    throw new CodedError("PAYROLL_ENTITY_AMBIGUOUS",
      "More than one ledger entity is active, so the pay entry has no " +
      "single place to post");
  }
  const entityId = await payrollEntity(tx, companyId);
  if (entityId === null) return false;
  const input = clearingEvent(step.event, ledgerFils(step.amount));
  await writePostingEvent(tx, await companyKeyOf(tx, deps, companyId), {
    companyId, entityId, sourceType: step.event, sourceId: step.fileId,
    revision: 1, event: step.event, entryDate: step.date,
    payload: payloadOf(input.groups), preparedBy: step.by,
    signedOffBy: step.signedOffBy, at, newId: deps.newId });
  return true;
}
