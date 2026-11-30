import type { Asset, CatId } from "./model";

/**
 * The register before anyone acts in the demo: four assets bought
 * before the ledger's window (all names and numbers fictional). They are
 * history: they post no live journal (they come in once as the demo
 * opening, postings.ts `assetsOpening`), and each carries an opening
 * balance, its accumulated depreciation as at 30 September 2026, by the
 * same straight-line rule (a test holds that). From October the monthly
 * run charges them like any other asset. The seed is code, not state,
 * so the start state stays plain data.
 */
const MAKER = "emp-027";

const seed = (n: number, tag: string, description: string,
  category: CatId, acquired: string, cost: number, residual: number,
  life: number, opening: number, location: string, supplier: string)
  : Asset => ({ id: `fa-s${n}`, tag, description, category, acquired,
  cost, residual, life, location, supplier, by: MAKER, on: acquired,
  seeded: true, opening, disposal: null });

export const SEED_ASSETS: readonly Asset[] = [
  seed(1, "FA-0001", "Laptop, general manager", "computer", "2024-03-15",
    780_000, 78_000, 36, 604_500, "Head office, General manager",
    "Gulf Peak Technology Trading LLC"),
  seed(2, "FA-0002", "Laptops, finance and HR team (5)", "computer",
    "2025-02-10", 1_845_500, 184_550, 36, 922_740,
    "Head office, finance and HR", "Gulf Peak Technology Trading LLC"),
  seed(3, "FA-0003", "Pool car, white sedan", "vehicles", "2025-06-01",
    9_200_000, 1_840_000, 60, 1_962_656, "Head office car park, pool",
    "Al Noor Auto Garage LLC"),
  seed(4, "FA-0004", "Workstations and meeting table", "furniture",
    "2023-09-01", 2_460_000, 123_000, 96, 900_691,
    "Head office, second floor", "Desert Rose Stationery Trading"),
];
