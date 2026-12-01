import {
  adjustDistance,
  DEMO_PLACES,
  DemoDistanceConnector,
  fils,
  priceMileage,
  type AdjustResult,
  type DemoPlace,
  type Fils,
} from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
} from "../components/explain/types";
import type { T } from "../i18n/t";
import { mileageOf, type MileageSlice } from "./state";

/**
 * The mileage working, pure. The place table is the engine's (so the
 * ids match by construction); the amount is the engine's priceMileage.
 * Nothing here reads a clock or changes state.
 */
export const PLACES: readonly DemoPlace[] = DEMO_PLACES;
export const CONNECTOR = DemoDistanceConnector;

export const placeName = (id: string): string =>
  PLACES.find((p) => p.id === id)?.name ?? id;

/** The longest and shortest claim the contract takes (MileageItemInput). */
export const KM_MIN = 1;
export const KM_MAX = 5000;

export type QuoteError = "places" | "same" | "unknown" | "km" | "reason" |
  "rate";

export interface Quote {
  from: string;
  to: string;
  computedKm: number;
  km: number;
  adjust: AdjustResult;
  perKmFils: number;
  rateVersion: number;
  total: Fils;
}

/** Whole km only: "" is no entry (null), anything else must be 1..5000. */
export function parseKm(t: string): number | null | "bad" {
  const v = t.trim();
  if (v === "") return null;
  if (!/^\d+$/.test(v)) return "bad";
  const n = Number(v);
  return n >= KM_MIN && n <= KM_MAX ? n : "bad";
}

/**
 * The figure for one pair of places. `entered` is the adjust field
 * ("" keeps the computed distance). A refusal names why; with no rate
 * set the quote still works out (as 0) so the screen can say so.
 */
export function quoteMileage(s: Pick<MileageSlice, "mileageSettings">,
  p: { from: string; to: string; entered: string; reason: string })
  : { ok: true; q: Quote } | { ok: false; error: QuoteError } {
  if (p.from === "" || p.to === "") return { ok: false, error: "places" };
  const d = CONNECTOR.distanceKm(p.from, p.to);
  if (!d.ok) return { ok: false, error: d.reason === "same-place"
    ? "same" : "unknown" };
  const entered = parseKm(p.entered);
  if (entered === "bad") return { ok: false, error: "km" };
  const adjust = adjustDistance({ computedKm: d.km, enteredKm: entered,
    reason: p.reason });
  if (adjust.needsReason || adjust.km === null) {
    return { ok: false, error: "reason" };
  }
  const rate = mileageOf(s);
  return { ok: true, q: { from: p.from, to: p.to, computedKm: d.km,
    km: adjust.km, adjust, perKmFils: rate.perKmFils,
    rateVersion: rate.version, total: priceMileage({ km: adjust.km,
      perKmFils: rate.perKmFils }) } };
}

/** "Why this figure": place pair, connector, km, rate, fils and total. */
export function mileageExplanation(q: Quote, t: T): Explanation {
  const from = placeName(q.from);
  const to = placeName(q.to);
  const km = `${q.km} km`;
  return { id: `mileage:${q.from}:${q.to}`, title: t("mileage.exTitle"),
    subject: `${from} - ${to}`,
    summary: t("mileage.exSummary", { from, to, km: q.km }),
    result: { label: t("mileage.exTotal"), value: money(q.total) },
    inputs: [
      { label: t("mileage.exPlaces"), value: text(`${from} - ${to}`),
        from: CONNECTOR.label },
      { label: t("mileage.exConnector"), value: text(CONNECTOR.label),
        from: CONNECTOR.label },
      { label: t("mileage.exKm"), value: count(q.km, km),
        from: q.adjust.adjusted ? t("mileage.exAdjusted",
          { computed: q.computedKm }) : CONNECTOR.label },
      { label: t("mileage.exRate"), value: money(fils(BigInt(q.perKmFils))),
        from: t("mileage.exRateFrom", { n: q.rateVersion }) },
    ],
    rules: [{ text: t("mileage.exRule"), status: "convention",
      statusLabel: null,
      citation: t("mileage.exRuleCite", { n: q.rateVersion }) }],
    steps: [
      { text: t("mileage.exStepKm", { km: q.km }),
        value: money(q.total), op: "add" },
      { text: t("mileage.exTotal"), value: money(q.total), op: "total" },
    ],
    notComputed: [t("mileage.exNotRoads"), t("mileage.exNotAdjust")],
    scope: t("mileage.exScope") };
}
