import { POINT_CHOICES } from "./types";
import type {
  MisuseReport,
  PointsData,
  Redemption,
  RewardItem,
} from "./types";
import { allowanceLeft, availableOf, itemOf } from "./model";

/**
 * The reducer for points, rewards and misuse reports. A refusal returns
 * the same state; the screens check first and say why. Points never touch
 * the pay run: nothing in this file reads or writes pay.
 */
export type PointsAction =
  | { type: "points-grant"; kudoId: string; from: string; to: string;
    points: number; today: string }
  | { type: "points-redeem"; by: string; itemId: string; today: string }
  | { type: "points-redeem-decide"; id: string; decision: "sign-off" |
    "decline"; by: string; today: string; reason?: string }
  | { type: "points-report"; by: string; kudoId: string; reason: string;
    today: string }
  | { type: "points-report-resolve"; id: string; by: string;
    resolution: string }
  | { type: "reward-save"; item: RewardItem };

export interface PointsSlice {
  xpoints: PointsData;
}

/** Reasons a misuse report needs at least this many characters. */
export const REPORT_MIN = 5;

export function reducePoints<S extends PointsSlice>(s: S,
  a: PointsAction): S {
  const d = s.xpoints;
  const put = (next: PointsData): S => ({ ...s, xpoints: next });
  switch (a.type) {
    case "points-grant": {
      if (a.from === a.to || !POINT_CHOICES.includes(a.points)) return s;
      if (allowanceLeft(d, a.from, a.today) < a.points) return s;
      return put({ ...d, next: d.next + 1, grants: [...d.grants,
        { id: `pg-${String(d.next)}`, kudoId: a.kudoId, from: a.from,
          to: a.to, points: a.points, on: a.today }] });
    }
    case "points-redeem": {
      const item = itemOf(d, a.itemId);
      if (item === undefined || !item.active) return s;
      if (availableOf(d, a.by) < item.points) return s;
      return put({ ...d, next: d.next + 1, redemptions: [...d.redemptions,
        { id: `rd-${String(d.next)}`, by: a.by, itemId: item.id,
          points: item.points, status: "requested", on: a.today }] });
    }
    case "points-redeem-decide": {
      const r = d.redemptions.find((x) => x.id === a.id);
      if (r === undefined || r.status !== "requested") return s;
      if (r.by === a.by) return s;
      if (a.decision === "decline" && (a.reason ?? "").trim() === "") {
        return s;
      }
      const done = (x: Redemption): Redemption => {
        const base: Redemption = { ...x,
          status: a.decision === "sign-off" ? "signed-off" : "declined",
          decidedBy: a.by, decidedOn: a.today };
        return a.decision === "decline"
          ? { ...base, reason: (a.reason ?? "").trim() } : base;
      };
      return put({ ...d, redemptions: d.redemptions.map((x) => x.id ===
        a.id ? done(x) : x) });
    }
    case "points-report": {
      if (a.reason.trim().length < REPORT_MIN) return s;
      const dup = d.reports.some((x) => x.by === a.by &&
        x.kudoId === a.kudoId && x.status === "open");
      if (dup) return s;
      const rep: MisuseReport = { id: `mr-${String(d.next)}`, by: a.by,
        kudoId: a.kudoId, reason: a.reason.trim(), on: a.today,
        status: "open" };
      return put({ ...d, next: d.next + 1, reports: [...d.reports, rep] });
    }
    case "points-report-resolve": {
      const r = d.reports.find((x) => x.id === a.id);
      if (r === undefined || r.status !== "open") return s;
      return put({ ...d, reports: d.reports.map((x) => x.id === a.id
        ? { ...x, status: "resolved", resolvedBy: a.by,
          resolution: a.resolution.trim() } : x) });
    }
    case "reward-save": {
      const exists = d.catalogue.some((x) => x.id === a.item.id);
      const fresh = !exists && a.item.id === `rw-new-${String(d.next)}`;
      const catalogue = exists
        ? d.catalogue.map((x) => x.id === a.item.id ? a.item : x)
        : [...d.catalogue, a.item];
      return put({ ...d, next: d.next + (fresh ? 1 : 0), catalogue });
    }
  }
}
