import type { DistanceBand } from "@payroll/contract";
import type { ClockPlace } from "../demo/data/clock-types";
import {
  placeAtSites,
  type Fix,
  type Placement,
  type SiteRef,
} from "@payroll/time-client/clock";
import type { GeoRule, GeoSiteRule, GeoOutcome } from "../demo/clock-state";
import type { DemoData } from "../demo/data/types";

/**
 * Which site rules apply to one person on one day, and where a reading
 * puts them against the sites that apply. Pure: the data and the store
 * are passed in. A person's home base is the head office or a branch
 * (read from their branch label); their shift is the day shift, or
 * late-night when it starts at or after 11:00, or none on a rest day.
 */

export const HQ_PLACE = "hq-abu-dhabi";
/** A shift starting at or after this minute is late-night (11:00). */
export const LATE_FROM_MINUTE = 660;

export type HomeBase = "hq" | "branch";
export type ShiftKind = "day" | "late-night" | null;

export interface GeoWho { homeBase: HomeBase; shift: ShiftKind }

/** The head office or a branch, by the person's branch label. */
export function homeBaseOf(d: DemoData, employeeId: string): HomeBase {
  const person = d.people.person(employeeId);
  const hq = d.clock.places.find((p) => p.id === HQ_PLACE);
  if (person === null || hq === undefined) return "branch";
  return person.branch.en.startsWith(hq.name) ? "hq" : "branch";
}

/** The day, late-night or no shift the person works on that date. */
export function shiftKindOf(start: number, working: boolean): ShiftKind {
  if (!working) return null;
  return start >= LATE_FROM_MINUTE ? "late-night" : "day";
}

/** Who a rule is checked for: the person's base and shift that day. */
export function whoFor(d: DemoData, employeeId: string, date: string)
  : GeoWho {
  const sh = d.clock.shift(employeeId, date);
  return { homeBase: homeBaseOf(d, employeeId), shift: sh === null
    ? null : shiftKindOf(sh.start, sh.working) };
}

/** True when the rule covers this person and shift. */
export function ruleApplies(r: GeoSiteRule, who: GeoWho): boolean {
  const people = r.people === "all" || r.people === who.homeBase;
  const shifts = r.shifts === "all" ||
    (who.shift !== null && r.shifts === who.shift);
  return people && shifts;
}

/**
 * The rule that applies now (Ruling 12). With the company's refusal on,
 * every outside or unplaced clock-in is refused, as the server does.
 * With it off (the default), a site's block rule is a flag.
 */
export function effectiveRule(rule: GeoRule, refuseOutside: boolean)
  : GeoRule {
  if (refuseOutside) return "block";
  return rule === "block" ? "flag" : rule;
}

/** The sites a person's rules cover, with each site's rule. */
export interface SitePlan {
  sites: SiteRef[];
  names: Record<string, string>;
  ruleOf: Record<string, GeoRule>;
}

export function sitePlan(places: readonly ClockPlace[],
  rules: readonly GeoSiteRule[], who: GeoWho): SitePlan {
  const plan: SitePlan = { sites: [], names: {}, ruleOf: {} };
  for (const r of rules) {
    if (!ruleApplies(r, who)) continue;
    const p = places.find((x) => x.id === r.placeId);
    if (p === undefined) continue;
    plan.sites.push({ id: p.id, area: { centre: { lat: p.lat,
      lng: p.lng }, radiusM: p.radiusM, polygon: null } });
    plan.names[p.id] = p.name;
    plan.ruleOf[p.id] = r.rule;
  }
  return plan;
}

/** One clock-in checked against the nearest applicable site. */
export interface GeoCheck {
  placeId: string;
  placeName: string;
  rule: GeoRule;
  placement: Placement;
  accuracyM: number | null;
  outcome: GeoOutcome;
}

/**
 * The check for one reading. Null when no site applies to the person (no
 * check is made). A null reading (location not allowed) is `none`.
 */
export function checkAgainst(fix: Fix | null, plan: SitePlan)
  : GeoCheck | null {
  const hit = placeAtSites(fix, plan.sites);
  if (hit === null) return null;
  return {
    placeId: hit.siteId,
    placeName: plan.names[hit.siteId] ?? hit.siteId,
    rule: plan.ruleOf[hit.siteId] ?? "block",
    placement: hit.placement,
    accuracyM: fix === null ? null : Math.round(fix.accuracyM),
    outcome: hit.placement.kind,
  };
}

/** The store fields one geofenced clock event keeps (never coordinates). */
export interface GeoFields {
  placeId: string | null;
  placeName: string | null;
  away: boolean;
  awayReason: string | null;
  /** The distance band of an outside reading (never metres). */
  distanceBand: DistanceBand | null;
  accuracyM: number | null;
  geoRule: GeoRule | null;
  geoOutcome: GeoOutcome | null;
  geoFlagged: boolean;
}
