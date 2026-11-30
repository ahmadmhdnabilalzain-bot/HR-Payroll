// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, NavCtx } from "../nav/types";
import { meOf } from "../payrun/flow/view";
import { waitingFor } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "assets" as const, rest });

const waits = (c: NavCtx) => waitingFor(c.state, meOf(c.data, c.state),
  c.data.payCalendar().asOf);

const runCount = (c: NavCtx): number | null => {
  const x = waits(c);
  const n = x.runs.length + x.months.length;
  return n === 0 ? null : n;
};

const catCount = (c: NavCtx): number | null => {
  const n = waits(c).changes.length;
  return n === 0 ? null : n;
};

/**
 * Fixed assets: the register, the category settings, the monthly
 * depreciation run and the register report, under Reports in the
 * Finance group. HR and the General manager only (the IT manager sees
 * no pay: `noIt`); a finance seat joins through nav/seats.ts. The counts
 * are their own numbers (what waits for this person); none of these ids
 * is a decision in the approvals inbox.
 */
export const AREAS: readonly Area[] = [
  { id: "assets.register", section: "reports", group: "finance",
    label: { en: "Fixed assets", ar: "الأصول الثابتة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("register"),
    blurb: "What the company owns, with its depreciation.",
    keywords: "fixed assets register asset tag laptop vehicle furniture " +
      "cost depreciation disposal books accounting finance" },
  { id: "assets.categories", section: "reports", group: "finance",
    label: { en: "Asset categories", ar: "فئات الأصول" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("categories"), count: catCount,
    blurb: "Useful life and residual percentage by category.",
    keywords: "asset categories useful life residual percentage " +
      "straight line computer equipment vehicles furniture accounts" },
  { id: "assets.run", section: "reports", group: "finance",
    label: { en: "Depreciation run", ar: "تشغيل الإهلاك" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("run"), count: runCount,
    blurb: "Run each month's depreciation; a second person signs off.",
    keywords: "depreciation run monthly month close accumulated " +
      "straight line sign off journal assets" },
  { id: "assets.report", section: "reports", group: "finance",
    label: { en: "Asset register report", ar: "تقرير سجل الأصول" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("report"),
    blurb: "Cost, accumulated depreciation and net book value.",
    keywords: "asset register report net book value accumulated " +
      "depreciation cost disposals gain loss opening balance pdf" },
];
