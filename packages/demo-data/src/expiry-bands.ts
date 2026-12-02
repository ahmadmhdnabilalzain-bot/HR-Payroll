import type { BucketCounts, ExpiryBucket } from "./wpe-expiry";

/**
 * The bands as totals (bb6). Imported by its own path
 * (`@payroll/demo-data/expiry-bands`), not from the barrel, so the
 * barrel stays as it was. Bands never overlap (wpe-expiry.ts bucketOf).
 */

/**
 * A view over the bands, for a total: "due-30" is Expired and Next 30
 * days; "due-60" is Expired, Next 30 days and 31 to 60 days. A single
 * band key is one band. Home's figures and the list's band links use
 * these keys, so a figure and the rows it opens always agree.
 */
export type ExpiryBand = "expired" | "30" | "60" | "90" | "due-30" |
  "due-60";

export const BAND_BUCKETS: Readonly<Record<ExpiryBand,
  readonly Exclude<ExpiryBucket, "later">[]>> = {
  expired: ["expired"], "30": ["30"], "60": ["60"], "90": ["90"],
  "due-30": ["expired", "30"], "due-60": ["expired", "30", "60"] };

/** The number a band shows: the sum of the named bands it covers. */
export function bandCount(c: BucketCounts, band: ExpiryBand): number {
  return BAND_BUCKETS[band].reduce((n, b) => n + c[b], 0);
}

/** Whether a row belongs to the band (a row in `later` never does). */
export const inBand = (band: ExpiryBand, r: { bucket: ExpiryBucket })
  : boolean => (BAND_BUCKETS[band] as readonly ExpiryBucket[])
    .includes(r.bucket);
