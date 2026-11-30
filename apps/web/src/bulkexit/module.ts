// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { bulkExitAudit } from "./audit";
import { BULK_EXIT_INITIAL, type BulkExitSlice } from "./model";
import {
  BULK_EXIT_ACTIONS,
  reduceBulkExit,
  type BulkExitAction,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BulkExitSlice {}
  interface ActionMap { bulkexit: BulkExitAction }
  interface SectionMap { bulkexit: true }
}

const TYPES = Object.fromEntries(BULK_EXIT_ACTIONS.map((t) =>
  [t, true])) as Record<BulkExitAction["type"], true>;

/**
 * Two pages in their own group, so no existing page's tabs change.
 * No count: nothing here is a decision in the approvals inbox, so
 * "Waiting for a decision" and the bar's counts never move.
 */
const AREAS: readonly Area[] = [
  { id: "pay.bulk-settle", section: "pay", group: "imports",
    label: { en: "Bulk final settlements",
      ar: "تسويات نهاية الخدمة المجمّعة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "bulkexit", rest: [] },
    keywords: "bulk final settlement import file csv paste leavers " +
      "gratuity unpaid leave batch end of service" },
  { id: "pay.resettle", section: "pay", group: "imports",
    label: { en: "Resettlement runs", ar: "دفعات إعادة التسوية" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "bulkexit", rest: ["resettle"] },
    keywords: "resettlement run balance due left without full pay " +
      "leaver not a payroll second payment" },
];

/**
 * Bulk final settlements from an imported file and resettlement runs
 * for people who left without full pay (LEDGER 24da rows 26 and 27).
 */
export default defineModule({
  id: "bulkexit",
  title: "Bulk settlements",
  sections: ["bulkexit"],
  slices: () => [
    slice<BulkExitAction>({ id: "bulkexit", initial: BULK_EXIT_INITIAL,
      types: TYPES, reduce: reduceBulkExit }),
  ],
  areas: () => [{ group: "bulkexit", areas: AREAS }],
  audit: () => [audit<BulkExitAction>(TYPES, (a, c) =>
    bulkExitAudit(a, c))],
});
