import {
  catOf,
  type Asset,
  type AssetsState,
  type CatChange,
  type CatId,
  type CatSetting,
  type Fils,
  type Run,
  REGISTER_START,
} from "./model";
import { addMonths, monthOf, monthsBetween } from "./months";
import { SEED_ASSETS } from "./seed";

export interface World {
  assets: Asset[];
  changes: CatChange[];
  runs: Run[];
}

/** The seeded rows and the ones made in the demo, as one world, with
 * the descriptive edits applied. */
export function world(p: AssetsState): World {
  const assets = [...SEED_ASSETS, ...p.assets].map((a): Asset =>
    p.edits[a.id] === undefined ? a : { ...a, ...p.edits[a.id]! });
  return { assets, changes: p.changes, runs: p.runs };
}

export const assetOf = (w: World, id: string): Asset | undefined =>
  w.assets.find((a) => a.id === id);

export const runOf = (w: World, id: string): Run | undefined =>
  w.runs.find((r) => r.id === id);

/** The life and residual percentage in force for new assets: the
 * latest signed-off change, else the category's default. */
export function settingOf(w: World, id: CatId): CatSetting {
  const done = w.changes.filter((c) => c.category === id &&
    c.state === "signed-off");
  const c = done[done.length - 1];
  const d = catOf(id);
  return c === undefined ? { life: d.life, residualPct: d.residualPct }
    : { life: c.life, residualPct: c.residualPct };
}

export const pendingChange = (w: World, id: CatId): CatChange | undefined =>
  w.changes.find((c) => c.category === id && c.state === "waiting");

export const postedRuns = (w: World): Run[] =>
  w.runs.filter((r) => r.state === "posted");

/** The run that holds a month: waiting or posted (not one declined or
 * taken back). */
export const runFor = (w: World, month: string): Run | undefined =>
  w.runs.find((r) => r.month === month &&
    (r.state === "waiting" || r.state === "posted"));

export const waitingRun = (w: World): Run | undefined =>
  w.runs.find((r) => r.state === "waiting");

/** The first month with no posted run; the register's start if none. */
export function firstUnposted(w: World): string {
  let m = REGISTER_START;
  while (postedRuns(w).some((r) => r.month === m)) m = addMonths(m, 1);
  return m;
}

export const lastPosted = (w: World): string | null => {
  const m = postedRuns(w).map((r) => r.month).sort();
  return m.length === 0 ? null : m[m.length - 1]!;
};

/** The months the run page lists: from the register's start to the
 * demo clock's month. */
export const runMonths = (today: string): string[] =>
  today < `${REGISTER_START}-01` ? []
    : monthsBetween(REGISTER_START, monthOf(today));

/** Accumulated depreciation as booked: the opening balance and every
 * posted run's line for the asset. */
export function accumulatedOf(w: World, a: Asset): Fils {
  if (a.disposal !== null) return a.disposal.accumulated;
  return a.opening + postedRuns(w).reduce((n, r) => n +
    r.lines.filter((l) => l.assetId === a.id)
      .reduce((m, l) => m + l.amount, 0), 0);
}

export const nbvOf = (w: World, a: Asset): Fils =>
  a.disposal !== null ? 0 : a.cost - accumulatedOf(w, a);

/** Does any run (waiting or posted) hold a line for the asset? */
export const hasRun = (w: World, id: string): boolean =>
  w.runs.some((r) => (r.state === "waiting" || r.state === "posted") &&
    r.lines.some((l) => l.assetId === id));

export const live = (w: World): Asset[] =>
  w.assets.filter((a) => a.disposal === null);

export type Standing = "inuse" | "full" | "disposed";

/** In use, fully depreciated (down to its residual), or disposed of. */
export const standingOf = (w: World, a: Asset): Standing =>
  a.disposal !== null ? "disposed"
    : a.cost - accumulatedOf(w, a) <= a.residual ? "full" : "inuse";
