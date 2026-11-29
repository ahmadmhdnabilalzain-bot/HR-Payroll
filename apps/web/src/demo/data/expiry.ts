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
import type { ExpiryData } from "./expiry-types";

/** The bb6 view over the demo company. Imported only by adapter.ts. */
export function adaptExpiry(c: DemoCompany): ExpiryData {
  const feed = expiryFeed(c);
  const gov = governmentLetters(c);
  const waiting = waitingOnHr(c);
  return {
    asOf: AS_OF,
    feed: () => feed,
    count: countExpiries,
    bucketOf,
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
