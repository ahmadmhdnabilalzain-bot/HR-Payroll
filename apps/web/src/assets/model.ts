/**
 * Fixed assets in the demo: the register of what the company owns, its
 * monthly depreciation and its disposals. Plain data and pure functions,
 * so the rules are tested without a screen.
 *
 * Money is whole fils in a safe integer (never a float). The ledger's
 * own lines are bigint; the conversion is in postings.ts.
 *
 * Depreciation method: straight line, monthly. Each month charges
 * (cost - residual) / life months in whole fils, rounded DOWN; the
 * final month takes the remainder ("final-month remainder"), so the
 * total depreciation is exactly cost minus residual. Depreciation
 * starts in the month of acquisition (a full month, whatever the day)
 * and a disposal month carries a full month too; nothing is charged
 * after the last month of the life or after the disposal month.
 */
export type Fils = number;

/** The most a single amount may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

/** The first month the books run depreciation for ("2026-10"): before
 * it the ledger holds nothing, and brought-forward assets carry an
 * opening balance as at the end of the month before. */
export const REGISTER_START = "2026-10";

export const MAX_LIFE = 600;

export const CAT_IDS = ["computer", "vehicles", "furniture"] as const;
export type CatId = (typeof CAT_IDS)[number];

export interface CategoryDef {
  id: CatId;
  en: string;
  ar: string;
  /** Cost account and accumulated depreciation account codes. */
  cost: string;
  acc: string;
  /** The defaults in force until a signed-off change. */
  life: number;
  residualPct: number;
}

export const CATEGORIES: readonly CategoryDef[] = [
  { id: "computer", en: "Computer equipment", ar: "معدات تقنية المعلومات",
    cost: "1210", acc: "1215", life: 36, residualPct: 10 },
  { id: "vehicles", en: "Vehicles", ar: "المركبات", cost: "1220",
    acc: "1225", life: 60, residualPct: 20 },
  { id: "furniture", en: "Furniture and fittings",
    ar: "الأثاث والتجهيزات", cost: "1230", acc: "1235", life: 96,
    residualPct: 5 },
];

export const catOf = (id: CatId): CategoryDef =>
  CATEGORIES.find((c) => c.id === id)!;

export const catName = (id: CatId, lang: "en" | "ar"): string =>
  catOf(id)[lang];

/** The accounts a depreciation and a disposal journal use. */
export const ACCRUED = "2020";
export const DEPRECIATION = "6130";
export const GAIN = "4910";
export const LOSS = "6140";

export interface CatSetting {
  life: number;
  residualPct: number;
}

export type ChangeState = "waiting" | "signed-off" | "declined" |
  "withdrawn";

/** A request to change a category's useful life and residual
 * percentage. A second person signs it off; it affects assets added
 * afterwards, never an asset already in the register or a past run. */
export interface CatChange {
  id: string;
  category: CatId;
  life: number;
  residualPct: number;
  reason: string;
  by: string;
  on: string;
  state: ChangeState;
  decidedBy: string | null;
  decidedOn: string | null;
  /** Why it was declined; "" when signed off or not yet decided. */
  declineReason: string;
}

export type Method = "sold" | "scrapped";

export interface Disposal {
  date: string;
  proceeds: Fils;
  method: Method;
  /** Accumulated depreciation to the disposal, as run. */
  accumulated: Fils;
  /** Proceeds less net book value: gain when positive, loss when
   * negative. Stored, so the journal never moves. */
  result: number;
  by: string;
  on: string;
}

export interface Asset {
  id: string;
  /** Unique, capitals: "FA-0001". */
  tag: string;
  description: string;
  category: CatId;
  /** ISO date; depreciation starts in this date's month. */
  acquired: string;
  cost: Fils;
  residual: Fils;
  life: number;
  location: string;
  supplier: string;
  by: string;
  on: string;
  /** From before the ledger window: posts no acquisition. */
  seeded: boolean;
  /** Accumulated depreciation as at the end of the month before the
   * register's start (brought forward); 0 for a new asset. */
  opening: Fils;
  disposal: Disposal | null;
}

/** What a person types for a new asset. */
export interface AssetInput {
  tag: string;
  description: string;
  category: CatId;
  acquired: string;
  cost: Fils;
  residual: Fils;
  life: number;
  location: string;
  supplier: string;
}

export interface Descriptive {
  description: string;
  location: string;
  supplier: string;
}

export interface RunLine {
  assetId: string;
  category: CatId;
  amount: Fils;
}

/** waiting for sign-off, posted (signed off), declined, taken back. */
export type RunState = "waiting" | "posted" | "declined" | "withdrawn";

export interface Run {
  id: string;
  /** "2026-10". */
  month: string;
  state: RunState;
  lines: RunLine[];
  total: Fils;
  /** The journal's date: the month's end, or the day itself if sooner. */
  date: string;
  by: string;
  on: string;
  decidedBy: string | null;
  decidedOn: string | null;
  reason: string;
}

export interface AssetsState {
  assets: Asset[];
  edits: Record<string, Descriptive>;
  changes: CatChange[];
  runs: Run[];
  next: { asset: number; change: number; run: number };
}

export interface AssetsSlice {
  assets: AssetsState;
}

export const ASSETS_INITIAL: AssetsState = {
  assets: [], edits: {}, changes: [], runs: [],
  next: { asset: 1, change: 1, run: 1 },
};
