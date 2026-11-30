import { CAT_IDS, type CatId, type Fils } from "./model";
import { accumulatedOf, live, type World } from "./world";

export interface Total {
  count: number;
  cost: Fils;
  acc: Fils;
  nbv: Fils;
  /** The brought-forward part: cost and opening accumulated of the
   * assets from before the ledger window. */
  openCost: Fils;
  openAcc: Fils;
}

const ZERO: Total = { count: 0, cost: 0, acc: 0, nbv: 0, openCost: 0,
  openAcc: 0 };

const plus = (t: Total, x: Total): Total => ({ count: t.count + x.count,
  cost: t.cost + x.cost, acc: t.acc + x.acc, nbv: t.nbv + x.nbv,
  openCost: t.openCost + x.openCost, openAcc: t.openAcc + x.openAcc });

/** The register as booked, per category and in all, for the assets
 * still held: cost, accumulated depreciation, net book value. */
export function totalsOf(w: World): { cats: Record<CatId, Total>;
  all: Total } {
  const cats = { computer: ZERO, vehicles: ZERO, furniture: ZERO };
  for (const a of live(w)) {
    const acc = accumulatedOf(w, a);
    cats[a.category] = plus(cats[a.category], { count: 1, cost: a.cost,
      acc, nbv: a.cost - acc, openCost: a.seeded ? a.cost : 0,
      openAcc: a.opening });
  }
  return { cats, all: CAT_IDS.reduce((t, c) => plus(t, cats[c]), ZERO) };
}

/** What the ledger holds for a category's accounts: the whole register.
 * The brought-forward part is in the books as the demo opening journals
 * (postings.ts, `assetsOpening`, G2); it stays shown apart. */
export const inLedger = (t: Total): { cost: Fils; acc: Fils } =>
  ({ cost: t.cost, acc: t.acc });
