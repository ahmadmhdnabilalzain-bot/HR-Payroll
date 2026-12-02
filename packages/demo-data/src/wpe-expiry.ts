import { addDays, daysBetween } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { displayDate, plural } from "./display";
import type { DemoCompany, DemoEmployee } from "./types";
import { dependantFeedEntries } from "./intel-pay-dependants";
import { FLEET_VEHICLES, plateText, vehicleName } from "./wpg-fleet";

/**
 * bb6: ONE expiry feed. Every paper with an end date (residence visa,
 * labour card, Emirates ID, passport, medical insurance and the
 * company's own licences) in one list, bucketed Expired / 30 days /
 * 60 days / 90 days. Home, the reports, People and search all read
 * this list, so their counts agree (tests/expiry.test.ts).
 *
 * FICTIONAL sample dates, fixed relative to the demo date (27 October
 * 2026): no randomness. The four rows of `c.documents` are carried as
 * they are (same ids), so the pay-run checks built on them do not
 * change. UAE nationals hold no residence visa or labour card; leavers
 * hold nothing.
 */

export type ExpiryKind = "residence-visa" | "labour-card" | "emirates-id" |
  "passport" | "medical-insurance" | "trade-licence" | "establishment-card" |
  "vehicle-registration" | "vehicle-insurance" | "regulated-role";

/**
 * The kinds every company has. "regulated-role" is not in this list:
 * a role record is a row only for a company whose register is on
 * (expiry-roles.ts), so a company without it keeps its counts.
 */
export const EXPIRY_KINDS: readonly ExpiryKind[] = ["residence-visa",
  "labour-card", "emirates-id", "passport", "medical-insurance",
  "trade-licence", "establishment-card", "vehicle-registration",
  "vehicle-insurance"];

/** The kinds a person holds; the others belong to the company. */
export const PERSON_KINDS: readonly ExpiryKind[] = ["residence-visa",
  "labour-card", "emirates-id", "passport", "medical-insurance"];

export const EXPIRY_KIND_WORD: Record<ExpiryKind, string> = {
  "residence-visa": "Residence visa", "labour-card": "Labour card",
  "emirates-id": "Emirates ID", passport: "Passport",
  "medical-insurance": "Medical insurance",
  "trade-licence": "Trade licence",
  "establishment-card": "Establishment card",
  "vehicle-registration": "Vehicle registration",
  "vehicle-insurance": "Vehicle insurance",
  "regulated-role": "Role record" };

export type ExpiryBucket = "expired" | "30" | "60" | "90" | "later";

export const EXPIRY_BUCKETS: readonly Exclude<ExpiryBucket, "later">[] =
  ["expired", "30", "60", "90"];

export const BUCKET_WORD: Record<ExpiryBucket, string> = {
  expired: "Expired", "30": "Next 30 days", "60": "31 to 60 days",
  "90": "61 to 90 days", later: "Later" };

/**
 * The one rule, and the bands never overlap: under 0 has expired; 0 to
 * 30 days is "Next 30 days" (it includes a paper that ends today, and
 * never an expired one); 31 to 60 days; 61 to 90 days; anything later
 * is not listed. Every surface reads its band from here.
 */
export function bucketOf(daysLeft: number): ExpiryBucket {
  if (daysLeft < 0) return "expired";
  if (daysLeft <= 30) return "30";
  if (daysLeft <= 60) return "60";
  return daysLeft <= 90 ? "90" : "later";
}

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

export interface ExpiryRow {
  id: string;
  kind: ExpiryKind;
  /** Null for the company's own licences. */
  employeeId: string | null;
  holderName: string;
  /** Masked only: the full number is never in the feed. */
  numberMasked: string;
  expiresOn: string;
  daysLeft: number;
  bucket: ExpiryBucket;
  /** A renewal already under way (a visa case), or null. */
  renewalCase: string | null;
  display: { kind: string; expires: string; when: string;
    bucket: string };
}

/** The group medical policy renews on this date for most people. */
export const GROUP_COVER_ENDS = "2026-12-31";

/** The company's group medical policy, held as one row. */
export const GROUP_POLICY = "Group medical policy";

/** People whose own medical cover ends on another date. */
export const COVER_ENDS: Readonly<Record<string, string>> = {
  "emp-018": addDays(AS_OF, -12),
  "emp-031": addDays(AS_OF, 20),
};

/** When someone's medical cover ends (their own date, or the group's). */
export const coverEndsOn = (employeeId: string): string =>
  COVER_ENDS[employeeId] ?? GROUP_COVER_ENDS;

/** [employee, kind, days from the demo date]: the near ones, by hand. */
const NEAR: readonly [string, ExpiryKind, number][] = [
  ["emp-020", "labour-card", -9],
  ["emp-005", "passport", -21],
  ["emp-017", "labour-card", 12],
  ["emp-021", "residence-visa", 18],
  ["emp-021", "labour-card", 18],
  ["emp-002", "passport", 41],
  ["emp-012", "labour-card", 47],
  ["emp-026", "emirates-id", 52],
  ["emp-029", "residence-visa", 75],
  ["emp-029", "labour-card", 75],
  ["emp-007", "emirates-id", 83],
];

/** The company's licences: [id, kind, days, masked number]. */
const COMPANY: readonly [string, ExpiryKind, number, string][] = [
  ["lic-001", "trade-licence", 34, "DEMO-TL-****17"],
  ["lic-002", "establishment-card", 88, "DEMO-EC-****42"],
];

const numberOf = (e: DemoEmployee): number => Number(e.id.slice(4));

/** Far dates, spread from the employee number and the kind. */
const farDays = (e: DemoEmployee, k: ExpiryKind): number =>
  120 + (numberOf(e) * 37 + EXPIRY_KINDS.indexOf(k) * 101) % 760;

const maskOf = (k: ExpiryKind, n: number): string => k === "emirates-id"
  ? "784-****-*******-*" : `DEMO-${k === "passport" ? "P" : k ===
    "labour-card" ? "L" : k === "medical-insurance" ? "M" : "V"}-****` +
    String(n % 100).padStart(2, "0");

/** "12 days left", "Today", "Expired 9 days ago". */
export function whenWords(daysLeft: number): string {
  if (daysLeft === 0) return "Expires today";
  return daysLeft > 0 ? `${plural(daysLeft, "day", "days")} left`
    : `Expired ${plural(-daysLeft, "day", "days")} ago`;
}

function row(id: string, kind: ExpiryKind, employeeId: string | null,
  holderName: string, numberMasked: string, expiresOn: string,
  renewalCase: string | null): ExpiryRow {
  const daysLeft = daysBetween(AS_OF, expiresOn);
  const bucket = bucketOf(daysLeft);
  return { id, kind, employeeId, holderName, numberMasked, expiresOn,
    daysLeft, bucket, renewalCase, display: {
      kind: EXPIRY_KIND_WORD[kind], expires: displayDate(expiresOn),
      when: whenWords(daysLeft), bucket: BUCKET_WORD[bucket] } };
}

const holds = (e: DemoEmployee, k: ExpiryKind): boolean =>
  !(e.nationality === "AE" && (k === "residence-visa" ||
    k === "labour-card"));

/** Renewal cases already open (see papers.ts visaCases). */
const OPEN_CASES: Readonly<Record<string, string>> = {
  "emp-017:residence-visa": "vc-1", "emp-022:emirates-id": "vc-2" };

/** Every paper with an end date, soonest first (expired at the top). */
export function expiryFeed(c: DemoCompany): ExpiryRow[] {
  const out: ExpiryRow[] = [];
  const active = c.employees.filter((e) => e.leavingDate === null &&
    e.joiningDate <= AS_OF);
  const given = new Set<string>();
  for (const d of c.documents) {
    const e = active.find((x) => x.id === d.employeeId);
    if (e === undefined) continue;
    given.add(`${e.id}:${d.kind}`);
    out.push(row(d.id, d.kind, e.id, e.fullName, d.number.masked,
      d.expiresOn, OPEN_CASES[`${e.id}:${d.kind}`] ?? null));
  }
  for (const e of active) {
    const near = new Map(NEAR.filter((n) => n[0] === e.id)
      .map((n) => [n[1], n[2]]));
    for (const k of PERSON_KINDS) {
      if (!holds(e, k) || given.has(`${e.id}:${k}`)) continue;
      // Cover on the group policy is one company row (below); a person
      // row only where their own cover ends on another date.
      if (k === "medical-insurance" && COVER_ENDS[e.id] === undefined) {
        continue;
      }
      const on = k === "medical-insurance" ? coverEndsOn(e.id)
        : addDays(AS_OF, near.get(k) ?? farDays(e, k));
      const n = numberOf(e) * 10 + PERSON_KINDS.indexOf(k);
      out.push(row(`exp-${e.id.slice(4)}-${k}`, k, e.id, e.fullName,
        maskOf(k, n), on, OPEN_CASES[`${e.id}:${k}`] ?? null));
    }
  }
  for (const [id, kind, days, masked] of COMPANY) {
    out.push(row(id, kind, null, c.company.name, masked,
      addDays(AS_OF, days), null));
  }
  out.push(row("lic-003", "medical-insurance", null, GROUP_POLICY,
    "DEMO-GM-****08", GROUP_COVER_ENDS, null));
  // Fleet: the Mulkiya and the insurance of every car not disposed, as
  // company rows (no holder), so they never reach a person's papers.
  for (const v of FLEET_VEHICLES) {
    if (v.status === "disposed") continue;
    const holder = `${plateText(v.plate)}, ${vehicleName(v)}`;
    out.push(row(`veh-reg-${v.id.slice(4)}`, "vehicle-registration", null,
      holder, `Mulkiya ****${v.plate.number.slice(-2)}`,
      v.registrationEndsOn, null));
    out.push(row(`veh-ins-${v.id.slice(4)}`, "vehicle-insurance", null,
      holder, `Policy ****${v.vin.slice(-2)}`, v.insuranceEndsOn, null));
  }
  for (const x of dependantFeedEntries(c)) {
    out.push(row(x.id, x.kind, x.employeeId, x.holderName, x.numberMasked,
      x.expiresOn, null));
  }
  return out.sort((a, b) => a.daysLeft - b.daysLeft ||
    a.id.localeCompare(b.id));
}

/** The rows within 90 days, or already expired: what needs action. */
export const needsAction = (rows: readonly ExpiryRow[]): ExpiryRow[] =>
  rows.filter((r) => r.bucket !== "later");

export type BucketCounts = Record<Exclude<ExpiryBucket, "later">, number>;

export interface ExpiryCounts {
  /** Expired plus within 90 days, every kind. */
  total: number;
  byBucket: BucketCounts;
  byKind: Record<ExpiryKind, BucketCounts>;
  /** Employee id to their counts (company licences are not here). */
  byPerson: Record<string, BucketCounts>;
  /** People with at least one paper expired or within 30 days. */
  peopleUrgent: number;
}

const zero = (): BucketCounts => ({ expired: 0, "30": 0, "60": 0,
  "90": 0 });

/** The counts every surface shows, from the feed's rows. */
export function countExpiries(rows: readonly ExpiryRow[]): ExpiryCounts {
  const byBucket = zero();
  const byKind = Object.fromEntries(EXPIRY_KINDS.map((k) =>
    [k, zero()])) as Record<ExpiryKind, BucketCounts>;
  const byPerson: Record<string, BucketCounts> = {};
  for (const r of needsAction(rows)) {
    const b = r.bucket as keyof BucketCounts;
    byBucket[b] += 1;
    (byKind[r.kind] ??= zero())[b] += 1;
    if (r.employeeId !== null) {
      const p = byPerson[r.employeeId] ?? zero();
      p[b] += 1;
      byPerson[r.employeeId] = p;
    }
  }
  const total = EXPIRY_BUCKETS.reduce((n, b) => n + byBucket[b], 0);
  const peopleUrgent = Object.values(byPerson)
    .filter((p) => p.expired + p["30"] > 0).length;
  return { total, byBucket, byKind, byPerson, peopleUrgent };
}

export const expiryCounts = (c: DemoCompany): ExpiryCounts =>
  countExpiries(expiryFeed(c));

export const EXPIRY_NOTE = "Dates are kept by HR from the papers on " +
  "file. Renewal is started here; the authority's own record decides.";
