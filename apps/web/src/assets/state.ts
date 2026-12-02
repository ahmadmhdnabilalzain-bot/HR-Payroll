import type { GrantId } from "../nav/seats";
import { maySign, mayWork, seatOfState, type Seat } from "./access";
import {
  ASSETS_INITIAL,
  type Asset,
  type AssetInput,
  type AssetsSlice,
  type AssetsState,
  type CatId,
  type Descriptive,
  type Fils,
  type Method,
  type Run,
} from "./model";
import { buildRun, runDate } from "./run";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import {
  cleanTag,
  decideWhy,
  runWhy,
  whyNotAdd,
  whyNotChange,
  whyNotDispose,
  whyNotRefigure,
  type Host as Rules,
} from "./rules";
import { accumulatedOf, assetOf, world } from "./world";

export type AssetsAction =
  | { type: "fa-asset-add"; input: AssetInput; by: string; on: string }
  | { type: "fa-asset-edit"; id: string; fields: Descriptive;
    figures: AssetInput | null; by: string; on: string }
  | { type: "fa-run-prepare"; month: string; by: string; on: string }
  | { type: "fa-run-withdraw"; id: string; by: string }
  | { type: "fa-run-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "fa-dispose"; id: string; date: string; proceeds: Fils;
    method: Method; by: string; on: string }
  | { type: "fa-cat-ask"; category: CatId; life: number;
    residualPct: number; reason: string; by: string; on: string }
  | { type: "fa-cat-decide"; id: string; by: string; on: string }
    & ({ verdict: "sign-off" } | { verdict: "decline"; reason: string })
  | { type: "fa-cat-withdraw"; id: string; by: string };

export const ASSETS_TYPES = ["fa-asset-add", "fa-asset-edit",
  "fa-run-prepare", "fa-run-withdraw", "fa-run-decide", "fa-dispose",
  "fa-cat-ask", "fa-cat-decide", "fa-cat-withdraw"] as const;

type Host = AssetsSlice & Rules & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

const swap = <T extends { id: string }>(xs: T[], id: string,
  f: (x: T) => T): T[] => xs.map((x) => x.id === id ? f(x) : x);

const describe = (f: Descriptive): Descriptive => ({
  description: clean(f.description, 200), location: clean(f.location, 200),
  supplier: clean(f.supplier, 200) });

function assetFrom(i: AssetInput, id: string, by: string, on: string)
  : Asset {
  return { id, tag: cleanTag(i.tag), ...describe(i), category: i.category,
    acquired: i.acquired, cost: i.cost, residual: i.residual, life: i.life,
    by, on, seeded: false, opening: 0, disposal: null };
}

export function reduceAssets<S extends Host>(s: S, a: AssetsAction): S {
  const p = s.assets;
  const seat = seatOfState(s);
  const set = (next: Partial<AssetsState>): S =>
    ({ ...s, assets: { ...p, ...next } });
  if (!mayWork(seat)) return s;
  const w = world(p);
  switch (a.type) {
    case "fa-asset-add": {
      if (whyNotAdd(s, a.input, a.on) !== null) return s;
      return set({ assets: [...p.assets, assetFrom(a.input,
        `fa-${p.next.asset}`, a.by, a.on)],
      next: { ...p.next, asset: p.next.asset + 1 } });
    }
    case "fa-asset-edit": {
      const x = assetOf(w, a.id);
      if (x === undefined || x.disposal !== null) return s;
      const f = describe(a.fields);
      if (f.description === "") return s;
      if (a.figures !== null) {
        if (whyNotRefigure(s, a.id, a.figures, a.on) !== null) return s;
        const own = p.assets.find((y) => y.id === a.id)!;
        return set({ assets: swap(p.assets, a.id, () => ({ ...own,
          ...assetFrom(a.figures!, a.id, own.by, own.on), ...f })) });
      }
      return set({ edits: { ...p.edits, [a.id]: f } });
    }
    case "fa-run-prepare": {
      if (runWhy(s, a.month, a.on) !== null) return s;
      const plan = buildRun(w.assets, a.month);
      const run: Run = { id: `run-${p.next.run}`, month: a.month,
        state: "waiting", lines: plan.lines, total: plan.total,
        date: runDate(a.month, a.on), by: a.by, on: a.on,
        decidedBy: null, decidedOn: null, reason: "" };
      return set({ runs: [...p.runs, run],
        next: { ...p.next, run: p.next.run + 1 } });
    }
    case "fa-run-withdraw": {
      const r = p.runs.find((x) => x.id === a.id);
      if (r === undefined || r.state !== "waiting" || r.by !== a.by) {
        return s;
      }
      return set({ runs: swap(p.runs, a.id, (x) => ({ ...x,
        state: "withdrawn" })) });
    }
    case "fa-run-decide": {
      const r = p.runs.find((x) => x.id === a.id);
      if (r === undefined || !maySign(seat) ||
        decideWhy(s, a.id, a.by, r.date) !== null) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ runs: swap(p.runs, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "posted" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        reason: a.verdict === "decline" ? cleanReason(a.reason) : "" })) });
    }
    case "fa-dispose": {
      if (whyNotDispose(s, a.id, a.date, a.proceeds, a.method,
        a.on) !== null) return s;
      const x = assetOf(w, a.id)!;
      const acc = accumulatedOf(w, x);
      return set({ assets: swap(p.assets, a.id, (y) => ({ ...y,
        disposal: { date: a.date, proceeds: a.proceeds, method: a.method,
          accumulated: acc, result: a.proceeds - (x.cost - acc),
          by: a.by, on: a.on } })) });
    }
    case "fa-cat-ask": {
      if (whyNotChange(s, a.category, a.life, a.residualPct, a.reason) !==
        null) return s;
      return set({ changes: [...p.changes, { id: `chg-${p.next.change}`,
        category: a.category, life: a.life, residualPct: a.residualPct,
        reason: clean(a.reason, 300), by: a.by, on: a.on,
        state: "waiting", decidedBy: null, decidedOn: null,
        declineReason: "" }],
      next: { ...p.next, change: p.next.change + 1 } });
    }
    case "fa-cat-decide": {
      const c = p.changes.find((x) => x.id === a.id);
      if (c === undefined || c.state !== "waiting" || c.by === a.by ||
        !maySign(seat)) return s;
      // The one rule for every decline: no valid reason, no decline.
      if (a.verdict === "decline" && !isDeclineReason(a.reason)) return s;
      return set({ changes: swap(p.changes, a.id, (x) => ({ ...x,
        state: a.verdict === "sign-off" ? "signed-off" : "declined",
        decidedBy: a.by, decidedOn: a.on,
        declineReason: a.verdict === "decline"
          ? cleanReason(a.reason) : "" })) });
    }
    case "fa-cat-withdraw": {
      const c = p.changes.find((x) => x.id === a.id);
      if (c === undefined || c.state !== "waiting" || c.by !== a.by) {
        return s;
      }
      return set({ changes: swap(p.changes, a.id, (x) => ({ ...x,
        state: "withdrawn" })) });
    }
  }
}

export { ASSETS_INITIAL };
export type { AssetsSlice, AssetsState };
