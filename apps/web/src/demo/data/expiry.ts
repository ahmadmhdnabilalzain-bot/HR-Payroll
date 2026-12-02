import {
  AS_OF,
  BUCKET_WORD,
  bucketOf,
  countExpiries,
  countGov,
  countWaiting,
  EXPIRY_KIND_WORD,
  EXPIRY_KINDS,
  EXPIRY_NOTE,
  expiryFeed,
  GOV_NOTE,
  GOV_STATUS_WORD,
  govDueWords,
  governmentLetters,
  sortGov,
  sortWaiting,
  waitingOnHr,
  waitingRow,
  type DemoCompany,
} from "@payroll/demo-data";
import { bandCount, inBand } from "@payroll/demo-data/expiry-bands";
import {
  byDueDate,
  regulatedRoleRows,
} from "@payroll/demo-data/expiry-roles";
import { enabled } from "../../tenant/modules";
import { tenantConfig } from "../../tenant/tenant";
import type { ExpiryData } from "./expiry-types";

/**
 * The one feed: the papers every company has and, for a company whose
 * regulated-role register is on, the register's records that carry an
 * end date (the fact of a record, never its contents). A company with
 * the module off gets the same rows as before, so its counts do not
 * move.
 */
export function feedOf(c: DemoCompany) {
  const base = expiryFeed(c);
  if (!enabled("regulated-roles")) return base;
  const ids = tenantConfig().regulated.roles.map((r) => r.id);
  return [...base, ...regulatedRoleRows(c, ids)].sort(byDueDate);
}

/** The bb6 view over the demo company. Imported only by adapter.ts. */
export function adaptExpiry(c: DemoCompany): ExpiryData {
  const feed = feedOf(c);
  const gov = governmentLetters(c);
  const waiting = waitingOnHr(c);
  return {
    asOf: AS_OF,
    feed: () => feed,
    count: countExpiries,
    bucketOf,
    bandCount,
    inBand,
    kinds: EXPIRY_KINDS,
    kindWord: EXPIRY_KIND_WORD,
    bucketWord: BUCKET_WORD,
    govLetters: () => gov,
    govCount: countGov,
    govSort: sortGov,
    govDueWords,
    govStatusWord: GOV_STATUS_WORD,
    waiting: () => waiting,
    waitingRow,
    waitingSort: sortWaiting,
    waitingCount: countWaiting,
    note: EXPIRY_NOTE,
    govNote: GOV_NOTE,
  };
}
