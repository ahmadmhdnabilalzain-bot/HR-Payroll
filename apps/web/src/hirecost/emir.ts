import {
  bandOf,
  countFacts,
  evalLarge,
  evalMid,
  type Band,
  type CountView,
  type MidEval,
  type PersonFacts,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { factsOf, recordsOf } from "../emirati/model";
import { packageTotal } from "../hirepol/model";
import type { ReqView } from "../recruiting/reqs";

/**
 * The effect on the company's Emiratisation count if a post planned
 * for an Emirati is filled, worked out from the company's own people
 * and the rules pack in packages/engine (status and source shown by
 * the screen, never added to here). A projection, not a finding: it
 * says nothing about a fine, a contribution or an authority's view.
 * What the pack does not state for the day is "Not computed", with
 * the reason.
 */
export type WhyNot = "no-pay" | "sector" | "mid-input" | "no-target";

export interface Side {
  band: Band;
  headcount: number;
  /** Plain count of Emiratis in skilled posts, null when not known. */
  have: number | null;
  skilled: number;
  /** Large band, target stated: posts to hold and the gap. */
  view: CountView | null;
  mid: MidEval | null;
}

export interface Projection {
  day: string;
  before: Side;
  after: Side;
  /** Why the target-based lines are not computed, or null. */
  whyNot: WhyNot | null;
  /** The request has no package, so the wage test is not read. */
  noPay: boolean;
  /** The rule keys the lines rest on, for status and source. */
  keys: string[];
}

const TARGET_KEYS = ["emirati.band50.targetBps",
  "emirati.band50.requiredRounding", "emirati.band50.denominator",
  "emirati.countedNationalities", "emirati.minWageFils"];
const MID_KEYS = ["emirati.band20.notificationRequired",
  "emirati.band20.activityCount"];

function sideOf(facts: readonly PersonFacts[], day: string,
  large: boolean, mid: boolean): Side {
  const counts = countFacts(facts, day);
  const lg = evalLarge(counts, day);
  const view = large && lg.target.kind === "target" ? lg.plain : null;
  return { band: bandOf(facts.length), headcount: facts.length,
    have: counts.plain, skilled: counts.skilledPosts, view,
    mid: mid ? evalMid(facts, day) : null };
}

export function project(d: DemoData, s: DemoState, r: ReqView):
  Projection {
  const day = d.workforce.seed.asOf;
  const recs = recordsOf(d.workforce.seed.people, s.emirati);
  const now = factsOf(recs, day);
  const ex = r.request.extras;
  const post: PersonFacts = { id: `post-${r.key}`, group: "emirati",
    skilled: true, basicFils: BigInt(ex?.pkg.basic ?? 0),
    totalFils: BigInt(ex === null ? 0 : packageTotal(ex.pkg)),
    permit: "unknown", wps: "unknown", pension: "unknown",
    joinedOn: day };
  const next = [...now, post];
  const regime = s.intel.settings.regime;
  const bandA = bandOf(next.length);
  const bandB = bandOf(now.length);
  const midOk = s.emirati.company.notified === "yes";
  const useLarge = regime !== "CBUAE_SECTOR";
  const mid = (b: Band): boolean => b === "mid" && midOk && useLarge;
  const before = sideOf(now, day, useLarge, mid(bandB));
  const after = sideOf(next, day, useLarge, mid(bandA));
  let whyNot: WhyNot | null = null;
  if (!useLarge) whyNot = "sector";
  else if (bandA === "large" && ex === null) whyNot = "no-pay";
  else if ((bandA === "mid" || bandB === "mid") && !midOk) {
    whyNot = "mid-input";
  } else if (bandA === "large" && after.view === null) {
    whyNot = "no-target";
  }
  if (ex === null) {
    after.have = null;
    after.view = null;
  }
  return { day, before, after, whyNot, noPay: ex === null,
    keys: bandA === "mid" ? MID_KEYS : TARGET_KEYS };
}
