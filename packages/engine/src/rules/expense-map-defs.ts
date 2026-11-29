// NEEDS NATIVE REVIEW: the Arabic category names are authored by Claude,
// not yet confirmed by a native speaker (the advisor method convention).
import { deepFreeze } from "../freeze";

/**
 * The starting expense category to ledger account map (LEDGER 24bn),
 * from docs/research/2026-11-29-expense-category-account-map.md,
 * section 5. Every row is a design choice of this product, not law and
 * not advice: the account is where a claim starts, the tax code is
 * "Not decided" (`UND`) for every receipt category so that no category
 * decides input tax recovery, and `basis` only names the rule text a
 * person should look at. The client's accountant confirms each row.
 *
 * Pure data. The rule pack (expense-map-pack.ts) turns each row into
 * flat per-category scalar params; expense-map.ts reads them.
 */
export type MapKind = "receipt" | "mileage" | "per-diem";

/** `claim`: paid through a claim; `ap-first`: a supplier bill first. */
export type MapRoute = "claim" | "ap-first";

/** The "no tax code" sentinel: mileage and per diem carry no VAT line. */
export const NO_TAX_CODE = "none";

/** The tax code a receipt starts on: "Not decided". */
export const UNDECIDED_TAX_CODE = "UND";

export interface ExpenseMapDef {
  code: string;
  en: string;
  ar: string;
  kind: MapKind;
  account: string;
  route: MapRoute;
  /** True: `receiptRequiredAbove` is seeded at "0.00". */
  receipt: boolean;
  vat: string;
  /** A Decision 17 case a person may check, or "" for none. */
  d17case: string;
  /** Where to look. A pointer, never a determination. */
  basis: string;
}

const r = (code: string, en: string, ar: string, account: string,
  basis: string, more: Partial<ExpenseMapDef> = {}): ExpenseMapDef =>
  ({ code, en, ar, kind: "receipt", account, route: "claim",
    receipt: true, vat: UNDECIDED_TAX_CODE, d17case: "", basis, ...more });

const rated = (code: string, en: string, ar: string, kind: MapKind,
  account: string, basis: string): ExpenseMapDef =>
  r(code, en, ar, account, basis, { kind, receipt: false,
    vat: NO_TAX_CODE });

export const EXPENSE_MAP_DEFS: readonly ExpenseMapDef[] = deepFreeze([
  r("flights", "Flights", "رحلات الطيران", "6610",
    "Decree-Law 54: a tax invoice; no blocking text found"),
  r("hotel", "Hotels and lodging", "الفنادق والإقامة", "6620",
    "Not Decision 17 case 3 or 4 (those are residence)"),
  r("taxi", "Taxi and local transport", "سيارات الأجرة والنقل المحلي",
    "6630", "Regulation 53(4) taxi; Decision 17 case 1 if home to work",
    { d17case: "transport" }),
  r("parking", "Parking", "مواقف السيارات", "6250",
    "Decision 17 case 6: proof with date, time, amount and tax",
    { d17case: "parking" }),
  r("tolls", "Salik and road tolls", "سالك ورسوم الطرق", "6220",
    "Salik VAT treatment not found (repo question 7)"),
  r("fuel", "Fuel", "الوقود", "6210",
    "Regulation 53(1)(b) if the vehicle is available for personal use"),
  rated("mileage", "Mileage, own vehicle", "بدل المسافة، مركبة خاصة",
    "mileage", "6260", "Priced at a dated company rate; no VAT line"),
  rated("per-diem", "Per diem", "بدل السفر اليومي", "per-diem", "6650",
    "No VAT line; pay and WPS treatment unverified"),
  r("meals", "Meals", "الوجبات", "6640",
    "Regulation 53(2)(a) hospitality is for non-staff; Decision 17 " +
      "case 2 is remote"),
  r("client-entertainment", "Client entertainment", "ضيافة العملاء",
    "6510", "Regulation 53(1)(a) names customers; 53(2)(a) defines it"),
  r("client-gifts", "Client gifts", "هدايا العملاء", "6520",
    "Gifts are not defined in the text read; treat as open"),
  r("mobile-internet", "Mobile, data and internet",
    "الهاتف المحمول والإنترنت", "6660",
    "Decision 17 case 5 if provided free under a documented policy",
    { d17case: "phone-internet" }),
  r("office-supplies", "Office supplies", "مستلزمات المكاتب", "6670",
    "Decree-Law 54: a tax invoice"),
  r("software", "Software and subscriptions", "البرمجيات والاشتراكات",
    "6120", "A foreign supplier may mean reverse charge; not supported"),
  r("memberships", "Memberships and licences", "العضويات والتراخيص",
    "6540", "Decree-Law 54: a tax invoice"),
  r("training", "Training and courses", "التدريب والدورات", "5430",
    "Decree-Law 54: a tax invoice"),
  r("medical", "Medical costs paid by staff",
    "تكاليف طبية يدفعها الموظفون", "5330",
    "Regulation 53(1)(c)(3) names insurance, not direct bills"),
  r("visa-id", "Visa and ID costs", "رسوم التأشيرات والهوية", "5410",
    "Government fee or agent fee; repo question 7"),
  r("gov-fees", "Government fees", "الرسوم الحكومية", "6410",
    "The chart already starts these on Not decided",
    { route: "ap-first" }),
  r("postage-courier", "Postage and courier", "البريد والشحن", "6550",
    "Decree-Law 54: a tax invoice"),
  r("staff-welfare", "Staff refreshments and events",
    "ضيافة وفعاليات الموظفين", "6530",
    "Regulation 53(1)(c): free to staff for personal benefit"),
  r("small-it", "Small IT equipment", "معدات تقنية صغيرة", "6110",
    "Capitalise or expense is the accountant's call (1210 or 6110)",
    { route: "ap-first" }),
  r("other", "Other approved expense", "مصروفات أخرى معتمدة", "6690",
    "Held for review; also where a company's own category falls"),
]);

/** Where a category with no map entry posts. */
export const FALLBACK_ACCOUNT = "6690";
