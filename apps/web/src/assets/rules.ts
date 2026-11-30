import { isValidIsoDate } from "@payroll/engine";
import { whyNotPlace, type LedgerEvent } from "../ledger/state";
import {
  CAT_IDS,
  isFils,
  MAX_LIFE,
  REGISTER_START,
  type AssetInput,
  type AssetsSlice,
  type CatId,
  type Fils,
} from "./model";
import { addMonths, monthOf } from "./months";
import { buildRun, runDate } from "./run";
import { depForMonth } from "./schedule";
import {
  assetOf,
  firstUnposted,
  hasRun,
  lastPosted,
  pendingChange,
  postedRuns,
  runFor,
  settingOf,
  waitingRun,
  world,
  type World,
} from "./world";

/** The state the rules read: the slice, and the ledger's own log (a
 * closed month refuses a step, as it refuses a journal). */
export type Host = AssetsSlice & { ledgerLog: readonly LedgerEvent[] };

/** Why a step is refused, as a code the screen turns into words. */
export type Why =
  | "bad-tag" | "tag-taken" | "no-description" | "bad-category"
  | "bad-date" | "future-date" | "bad-cost" | "bad-residual"
  | "bad-life" | "closed-month" | "soft-closed-month" | "no-open-month"
  | "run-waiting" | "month-run" | "not-found" | "disposed" | "locked"
  | "not-waiting" | "same-person" | "need-reason" | "month-done"
  | "out-of-order" | "after-today" | "nothing" | "unrun-months"
  | "before-acquired" | "seeded" | "bad-proceeds" | "bad-method"
  | "change-waiting" | "same-setting" | "bad-pct";

const TAG = /^[A-Z0-9][A-Z0-9-]{0,19}$/;
export const cleanTag = (t: string): string => t.trim().toUpperCase();

/** A step dated in a month the ledger will not take. */
function placeWhy(h: Host, date: string): Why | null {
  const w = whyNotPlace(h.ledgerLog, date);
  return w === null ? null : w === "closed-month" ? "closed-month"
    : w === "soft-closed-month" ? "soft-closed-month" : "no-open-month";
}

/** The money and life rules, shared by an add and an edit. */
function moneyWhy(i: Pick<AssetInput, "cost" | "residual" | "life" |
  "category">): Why | null {
  if (!(CAT_IDS as readonly string[]).includes(i.category)) {
    return "bad-category";
  }
  if (!isFils(i.cost) || i.cost <= 0) return "bad-cost";
  if (!isFils(i.residual) || i.residual > i.cost) return "bad-residual";
  if (!Number.isInteger(i.life) || i.life < 1 || i.life > MAX_LIFE) {
    return "bad-life";
  }
  return null;
}

function dateWhy(h: Host, w: World, date: string, today: string)
  : Why | null {
  if (!isValidIsoDate(date)) return "bad-date";
  if (date > today) return "future-date";
  const placed = placeWhy(h, date);
  if (placed !== null) return placed;
  const last = lastPosted(w);
  return last !== null && monthOf(date) <= last ? "month-run" : null;
}

/** Why an asset may not be added, or null when it may. */
export function whyNotAdd(h: Host, i: AssetInput, today: string)
  : Why | null {
  const w = world(h.assets);
  const tag = cleanTag(i.tag);
  if (!TAG.test(tag)) return "bad-tag";
  if (w.assets.some((a) => a.tag === tag)) return "tag-taken";
  if (i.description.trim() === "") return "no-description";
  return moneyWhy(i) ?? dateWhy(h, w, i.acquired, today) ??
    (waitingRun(w) !== undefined ? "run-waiting" : null);
}

/** Why the cost, life, residual, category or date of an asset may not
 * change: it has been run, or it is disposed of, or from before. */
export function whyNotRefigure(h: Host, id: string, i: AssetInput,
  today: string): Why | null {
  const w = world(h.assets);
  const a = assetOf(w, id);
  if (a === undefined) return "not-found";
  if (a.seeded) return "locked";
  if (a.disposal !== null) return "disposed";
  const tag = cleanTag(i.tag);
  if (!TAG.test(tag)) return "bad-tag";
  if (w.assets.some((x) => x.tag === tag && x.id !== id)) return "tag-taken";
  if (hasRun(w, id) || waitingRun(w) !== undefined) {
    return waitingRun(w) !== undefined ? "run-waiting" : "locked";
  }
  return moneyWhy(i) ?? dateWhy(h, w, i.acquired, today);
}

/** The months a run needs before this month, that are not posted. */
export function runWhy(h: Host, month: string, today: string)
  : Why | null {
  const w = world(h.assets);
  if (!/^\d{4}-\d{2}$/.test(month) || month < REGISTER_START ||
    month > monthOf(today)) return "bad-date";
  if (runFor(w, month) !== undefined) return "month-done";
  if (waitingRun(w) !== undefined) return "run-waiting";
  if (firstUnposted(w) !== month) return "out-of-order";
  const closed = placeWhy(h, runDate(month, today));
  if (closed !== null) return closed;
  return buildRun(w.assets, month).total === 0 ? "nothing" : null;
}

/** Why a waiting run may not be signed off by this person now. */
export function decideWhy(h: Host, id: string, by: string, date: string)
  : Why | null {
  const r = h.assets.runs.find((x) => x.id === id);
  if (r === undefined) return "not-found";
  if (r.state !== "waiting") return "not-waiting";
  if (r.by === by) return "same-person";
  return placeWhy(h, date);
}

/** Why an asset may not be disposed of. */
export function whyNotDispose(h: Host, id: string, date: string,
  proceeds: Fils, method: string, today: string): Why | null {
  const w = world(h.assets);
  const a = assetOf(w, id);
  if (a === undefined) return "not-found";
  if (a.disposal !== null) return "disposed";
  if (a.seeded) return "seeded";
  if (method !== "sold" && method !== "scrapped") return "bad-method";
  if (!isFils(proceeds)) return "bad-proceeds";
  if (!isValidIsoDate(date)) return "bad-date";
  if (date > today) return "after-today";
  if (date < a.acquired) return "before-acquired";
  const placed = placeWhy(h, date);
  if (placed !== null) return placed;
  if (waitingRun(w) !== undefined) return "run-waiting";
  return unrunMonths(w, id, monthOf(date)).length > 0
    ? "unrun-months" : null;
}

/** The months up to `upTo` in which the asset is charged but no
 * posted run holds them: they must be run before a disposal. */
export function unrunMonths(w: World, id: string, upTo: string): string[] {
  const a = assetOf(w, id);
  if (a === undefined) return [];
  const done = new Set(postedRuns(w).map((r) => r.month));
  const out: string[] = [];
  const from = monthOf(a.acquired) < REGISTER_START ? REGISTER_START
    : monthOf(a.acquired);
  for (let m = from; m <= upTo; m = addMonths(m, 1)) {
    if (depForMonth({ ...a, disposal: null }, m) > 0 && !done.has(m)) {
      out.push(m);
    }
  }
  return out;
}

/** Why a category change may not be asked for. */
export function whyNotChange(h: Host, category: CatId, life: number,
  pct: number, reason: string): Why | null {
  if (!(CAT_IDS as readonly string[]).includes(category)) {
    return "bad-category";
  }
  if (!Number.isInteger(life) || life < 1 || life > MAX_LIFE) {
    return "bad-life";
  }
  if (!Number.isInteger(pct) || pct < 0 || pct > 90) return "bad-pct";
  if (reason.trim().length < 3) return "need-reason";
  const w = world(h.assets);
  if (pendingChange(w, category) !== undefined) return "change-waiting";
  const now = settingOf(w, category);
  return now.life === life && now.residualPct === pct ? "same-setting"
    : null;
}
