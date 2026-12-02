import type {
  BucketCounts,
  ExpiryBucket,
  ExpiryCounts,
  ExpiryKind,
  ExpiryRow,
  GovAttachment,
  GovComment,
  GovCounts,
  GovLetter,
  GovStatus,
  SlaWord,
  WaitingCounts,
  WaitingRow,
  WaitingType,
} from "@payroll/demo-data";
import type { ExpiryBand } from "@payroll/demo-data/expiry-bands";

export type { ExpiryBand };

/**
 * bb6: the one expiry feed, the government letters register and the
 * Waiting on HR queue, as the screens read them. Built in expiry.ts,
 * which only adapter.ts imports; the package's shapes are re-exported
 * as types so screens never import the package.
 */
export type {
  BucketCounts,
  ExpiryBucket,
  ExpiryCounts,
  ExpiryKind,
  ExpiryRow,
  GovAttachment,
  GovComment,
  GovCounts,
  GovLetter,
  GovStatus,
  SlaWord,
  WaitingCounts,
  WaitingRow,
  WaitingType,
};

export interface ExpiryData {
  asOf: string;
  /** Every paper with an end date, soonest first; numbers masked. */
  feed(): ExpiryRow[];
  count(rows: readonly ExpiryRow[]): ExpiryCounts;
  bucketOf(daysLeft: number): ExpiryBucket;
  /** The sum of the bands a band key covers (Home's figures use it). */
  bandCount(c: BucketCounts, band: ExpiryBand): number;
  /** Whether a feed row is in the band. */
  inBand(band: ExpiryBand, r: { bucket: ExpiryBucket }): boolean;
  kinds: readonly ExpiryKind[];
  kindWord: Record<ExpiryKind, string>;
  bucketWord: Record<ExpiryBucket, string>;
  /** The register, overdue first. */
  govLetters(): GovLetter[];
  govCount(rows: readonly { dueOn: string; status: GovStatus }[])
    : GovCounts;
  govSort<T extends { dueOn: string; status: GovStatus }>(
    rows: readonly T[]): T[];
  govDueWords(l: { dueOn: string; status: GovStatus }): string;
  govStatusWord: Record<GovStatus, string>;
  /** The queue as the data holds it (before the demo's changes). */
  waiting(): WaitingRow[];
  waitingRow(type: WaitingType, sourceId: string, title: string,
    employeeId: string, raisedOn: string): WaitingRow;
  waitingSort<T extends WaitingRow>(rows: readonly T[]): T[];
  waitingCount(rows: readonly WaitingRow[]): WaitingCounts;
  note: string;
  govNote: string;
}
