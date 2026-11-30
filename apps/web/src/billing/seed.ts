import { daysInMonth, isoOf, isWorkday } from "./dates";
import type { BillClient, BillEntry, BillProject } from "./types";

/**
 * The fictional client work of the demo: three clients that do not
 * exist, five projects and two months of hours (September and October
 * 2026, to the demo's date). It sits beside the demo company and feeds
 * no payroll figure: nothing here is read by the pay run, the ledger or
 * any report outside this module. Rates are demonstration figures.
 */
export const CLIENTS: readonly BillClient[] = [
  { id: "cl-gulf-harbour", name: { en: "Gulf Harbour Trading",
    ar: "الخليج هاربر للتجارة" } },
  { id: "cl-falcon-ridge", name: { en: "Falcon Ridge Holdings",
    ar: "فالكون ريدج القابضة" } },
  { id: "cl-al-noor", name: { en: "Al Noor Logistics",
    ar: "النور للخدمات اللوجستية" } },
];

const h = (hours: number): number => hours * 60;

export const PROJECTS: readonly BillProject[] = [
  { id: "prj-credit-review", clientId: "cl-gulf-harbour",
    name: { en: "Credit review pack", ar: "حزمة مراجعة الائتمان" },
    status: "active", budgetMinutes: h(360), rounding: "half-up",
    rates: { roles: { "credit-analyst": 22000,
      "credit-risk-manager": 32000 }, people: { "emp-023": 24050 } } },
  { id: "prj-treasury-map", clientId: "cl-gulf-harbour",
    name: { en: "Treasury process map", ar: "خريطة عمليات الخزينة" },
    status: "active", budgetMinutes: h(140), rounding: "half-even",
    rates: { roles: { "relationship-manager": 27500 }, people: {} } },
  { id: "prj-payments-recon", clientId: "cl-al-noor",
    name: { en: "Payments reconciliation support",
      ar: "دعم مطابقة المدفوعات" },
    status: "active", budgetMinutes: h(320), rounding: "half-up",
    rates: { roles: { "payments-officer": 19000,
      "operations-manager": 30000 }, people: { "emp-018": 20250 } } },
  { id: "prj-systems-support", clientId: "cl-al-noor",
    name: { en: "Systems migration support",
      ar: "دعم ترحيل الأنظمة" },
    status: "active", budgetMinutes: h(150), rounding: "up",
    rates: { roles: { "systems-engineer": 28000 }, people: {} } },
  { id: "prj-compliance-check", clientId: "cl-falcon-ridge",
    name: { en: "Compliance health check", ar: "فحص سلامة الالتزام" },
    status: "on-hold", budgetMinutes: h(100), rounding: "down",
    rates: { roles: { "compliance-officer": 26000, "aml-analyst": 21000 },
      people: {} } },
  { id: "prj-branch-study", clientId: "cl-falcon-ridge",
    name: { en: "Branch footfall study", ar: "دراسة حركة الفروع" },
    status: "closed", budgetMinutes: h(40), rounding: "half-up",
    rates: { roles: { "branch-manager": 30000 }, people: {} } },
];

/** Who works on what: the days they log (every `mod`th working day,
 * from `skip`) and the minutes of each, cycling. */
interface Staffing { who: string; project: string; mod: number;
  skip: number; minutes: readonly number[]; months: readonly string[] }

const BOTH = ["2026-09", "2026-10"] as const;
const STAFFING: readonly Staffing[] = [
  { who: "emp-021", project: "prj-credit-review", mod: 4, skip: 0,
    minutes: [h(2), h(3)], months: BOTH },
  { who: "emp-022", project: "prj-credit-review", mod: 1, skip: 0,
    minutes: [h(6) + 30, h(7)], months: BOTH },
  { who: "emp-023", project: "prj-credit-review", mod: 2, skip: 1,
    minutes: [h(5) + 20, h(4) + 40, h(6)], months: BOTH },
  { who: "emp-012", project: "prj-treasury-map", mod: 2, skip: 0,
    minutes: [h(4), h(3) + 30], months: BOTH },
  { who: "emp-013", project: "prj-treasury-map", mod: 3, skip: 1,
    minutes: [h(5), h(2) + 45], months: BOTH },
  { who: "emp-016", project: "prj-payments-recon", mod: 5, skip: 2,
    minutes: [h(1) + 30, h(2)], months: BOTH },
  { who: "emp-017", project: "prj-payments-recon", mod: 1, skip: 0,
    minutes: [h(6), h(5) + 15, h(6) + 45], months: BOTH },
  { who: "emp-018", project: "prj-payments-recon", mod: 2, skip: 0,
    minutes: [h(5) + 30, h(6) + 10], months: BOTH },
  { who: "emp-031", project: "prj-systems-support", mod: 2, skip: 0,
    minutes: [h(7), h(6) + 20], months: BOTH },
  { who: "emp-030", project: "prj-systems-support", mod: 6, skip: 3,
    minutes: [h(2)], months: BOTH },
  { who: "emp-024", project: "prj-compliance-check", mod: 3, skip: 0,
    minutes: [h(4) + 30, h(3)], months: BOTH },
  { who: "emp-025", project: "prj-compliance-check", mod: 3, skip: 2,
    minutes: [h(5), h(4)], months: BOTH },
  { who: "emp-003", project: "prj-branch-study", mod: 4, skip: 1,
    minutes: [h(3)], months: ["2026-09"] },
];

/** The last day with hours: the demo's date. */
const LAST = "2026-10-27";

function entriesOf(st: Staffing): BillEntry[] {
  const out: BillEntry[] = [];
  let n = 0;
  for (const period of st.months) {
    for (let day = 1; day <= daysInMonth(period); day++) {
      const date = isoOf(period, day);
      if (date > LAST || !isWorkday(date)) continue;
      n += 1;
      if ((n + st.skip) % st.mod !== 0) continue;
      const minutes = st.minutes[n % st.minutes.length] ?? h(1);
      out.push({ id: `E-${st.who}-${st.project.slice(4, 8)}-${date}`,
        employeeId: st.who, projectId: st.project, date, minutes,
        // Every fifth logged day is internal time the client is not
        // charged for (a team sync, a handover).
        billable: out.length % 5 !== 4 });
    }
  }
  return out;
}

export const SEED_ENTRIES: readonly BillEntry[] =
  STAFFING.flatMap(entriesOf);

/** Sheets (`employee|month`) already signed off at the start: all of
 * September, and some of October. The rest wait for a manager. */
const OCT_SIGNED = ["emp-021", "emp-022", "emp-012", "emp-016",
  "emp-031", "emp-003"];

export const SEED_SIGNED: ReadonlySet<string> = new Set([
  ...STAFFING.filter((s) => s.months.includes("2026-09"))
    .map((s) => `${s.who}|2026-09`),
  ...OCT_SIGNED.map((id) => `${id}|2026-10`),
]);

export const PERIODS: readonly string[] = ["2026-09", "2026-10"];
export const DEFAULT_PERIOD = "2026-10";
