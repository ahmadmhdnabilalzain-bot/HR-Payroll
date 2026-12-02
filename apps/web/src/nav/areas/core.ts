// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { approvalBlockedBy, runApprovalId } from "../../demo/derive";
import { personFor, requestRows } from "../../demo/time-off";
import { expiryCounts, urgentCount } from "../../people/expiry/model";
import type { Area, NavCtx } from "../types";

/**
 * Leave requests waiting for the viewer's decision, for HR and the
 * General manager (they decide every one). A manager's leave decisions
 * are counted once, under Requests (requests.waiting), so this entry
 * does not count them again; other seats decide no leave here.
 */
function waitingLeave(c: NavCtx): number | null {
  if (c.state.role !== "hr" && c.state.role !== "gm") return null;
  return requestRows(c.data, c.state).filter((r) => r.state === "waiting")
    .length;
}

const HR_GM = ["hr", "gm"] as const;
const STAFF = ["manager", "employee"] as const;
const me = (c: NavCtx): string => personFor(c.data, c.state.role);

/**
 * The areas built in the first demo (Home, Pay run, People, Time off,
 * Reports), owned by WP1. Area packages add theirs in their own file.
 */
export const CORE_AREAS: readonly Area[] = [
  { id: "people.everyone", section: "people", group: "team",
    label: { en: "Everyone", ar: "الجميع" }, status: "live",
    archetype: "LF", route: { section: "people" },
    roles: ["hr", "gm", "it"],
    keywords: "staff employees list directory" },
  { id: "people.expiring", section: "people", group: "papers",
    label: { en: "Documents expiring", ar: "مستندات تنتهي صلاحيتها" },
    status: "live", archetype: "LF", roles: HR_GM,
    // bb6: the one expiry screen; the count is Expired plus 30 days.
    route: { section: "people", rest: ["papers", "expiring"] },
    count: (c) => urgentCount(expiryCounts(c.data)),
    keywords: "visa passport emirates id labour card insurance expiry" },
  { id: "time.requests", section: "time", group: "leave",
    label: { en: "Leave requests", ar: "طلبات الإجازة" }, status: "live",
    archetype: "custom", route: { section: "time-off" },
    count: waitingLeave, keywords: "leave holiday vacation time off" },
  { id: "pay.run", section: "pay", group: "month",
    label: { en: "Pay run", ar: "دورة الرواتب" },
    status: "live", archetype: "SF", roles: HR_GM,
    route: { section: "pay-run", rest: ["review"] },
    count: (c) => approvalBlockedBy(c.data, c.state).length, stopsPay: true,
    keywords: "payroll run review fix approve salary" },
  { id: "pay.approve", section: "pay", group: "month",
    label: { en: "Sign-off", ar: "التوقيع" }, status: "live",
    archetype: "SF", roles: HR_GM,
    route: { section: "pay-run", rest: ["approve"] },
    count: (c) => {
      const id = runApprovalId(c.data);
      return id !== null && c.state.decided[id] === undefined ? 1 : 0;
    }, keywords: "approve sign off maker checker" },
  { id: "pay.file", section: "pay", group: "month",
    label: { en: "Salary file", ar: "ملف الرواتب" }, status: "live",
    archetype: "SF", roles: HR_GM,
    route: { section: "pay-run", rest: ["pay"] },
    keywords: "wps sif bank file" },
  { id: "pay.myslip", section: "pay", group: "month",
    label: { en: "My payslip", ar: "قسيمة راتبي" }, status: "live",
    archetype: "RT", roles: STAFF,
    route: (c) => ({ section: "people", rest: [me(c), "payslip"] }),
    keywords: "payslip salary net" },
  { id: "reports.summary", section: "reports", group: "pay",
    label: { en: "Payroll summary", ar: "ملخص الرواتب" }, status: "live",
    archetype: "RP", roles: HR_GM,
    route: { section: "reports", rest: ["summary"] },
    keywords: "register report" },
  { id: "reports.departments", section: "reports", group: "pay",
    label: { en: "Cost by department", ar: "التكلفة حسب القسم" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: { section: "reports", rest: ["departments"] } },
  { id: "reports.files", section: "reports", group: "pay",
    label: { en: "Salary file register", ar: "سجل ملفات الرواتب" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: { section: "reports", rest: ["files"] }, keywords: "wps sif" },
  { id: "reports.nationality", section: "reports", group: "people",
    label: { en: "Nationalities", ar: "العدد حسب الجنسية" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: { section: "reports", rest: ["nationality"] },
    keywords: "headcount by nationality emiratisation nationals" },
  { id: "reports.documents", section: "reports", group: "people",
    label: { en: "Document expiry", ar: "تقرير المستندات" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: { section: "reports", rest: ["documents"] },
    keywords: "documents expiring report visa passport" },
  /* Requests and Me: nav/areas/home-me.ts (WP10). */
];
