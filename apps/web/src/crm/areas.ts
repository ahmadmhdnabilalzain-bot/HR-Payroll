// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { waitingFor, type Waiting } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "crm", rest });

const count = (pick: (x: Waiting) => number) =>
  (c: NavCtx): number | null => {
    const n = pick(waitingFor(c.data, c.state, meOf(c.data, c.state)));
    return n === 0 ? null : n;
  };

/**
 * CRM and sales, under the Sales group of the pay section: leads,
 * contacts, the pipeline, activities, quotations, renewals, follow-ups
 * and reports, and one Setup page for the template. The counts are
 * this person's own numbers (quotations waiting for their sign-off,
 * renewals due, follow-ups due); none of these ids is a decision in the
 * approvals inbox, so "Waiting for a decision" never moves. The module
 * is off by default: no sector turns it on.
 */
export const AREAS: readonly Area[] = [
  { id: "crm.overview", section: "pay", group: "sales",
    label: { en: "CRM overview", ar: "نظرة عامة على المبيعات" },
    status: "live", archetype: "custom", roles: OFFICE, route: at(),
    keywords: "crm sales overview pipeline forecast leads quotations " +
      "renewals مبيعات نظرة عامة خط المبيعات" },
  { id: "crm.leads", section: "pay", group: "sales",
    label: { en: "Leads", ar: "العملاء المحتملون" },
    status: "live", archetype: "LF", roles: OFFICE, route: at("leads"),
    keywords: "leads prospects enquiries convert source qualify " +
      "عملاء محتملون استفسارات تحويل" },
  { id: "crm.contacts", section: "pay", group: "sales",
    label: { en: "Contacts and companies", ar: "جهات الاتصال والشركات" },
    status: "live", archetype: "LF", roles: OFFICE, route: at("contacts"),
    keywords: "contacts companies customers people clients trn " +
      "جهات اتصال شركات عملاء" },
  { id: "crm.pipeline", section: "pay", group: "sales",
    label: { en: "Sales pipeline", ar: "خط المبيعات" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("pipeline"), keywords: "pipeline board opportunities " +
      "stages deals forecast win lose lost reason فرص مراحل توقعات" },
  { id: "crm.activities", section: "pay", group: "sales",
    label: { en: "Sales activities", ar: "أنشطة المبيعات" },
    status: "live", archetype: "LF", roles: OFFICE,
    route: at("activities"), count: count((x) => x.activities.length),
    keywords: "activities calls meetings tasks notes due overdue " +
      "أنشطة مكالمات اجتماعات مهام" },
  { id: "crm.quotes", section: "pay", group: "sales",
    label: { en: "Quotations", ar: "عروض الأسعار" },
    status: "live", archetype: "LF", roles: OFFICE, route: at("quotes"),
    count: count((x) => x.quotes.length), keywords: "quotations " +
      "quotes quote offers sign off versions pdf convert invoice draft " +
      "عروض أسعار توقيع نسخة" },
  { id: "crm.renewals", section: "pay", group: "sales",
    label: { en: "Due for renewal", ar: "مستحقة للتجديد" },
    status: "live", archetype: "LF", roles: OFFICE,
    route: at("renewals"), count: count((x) => x.renewals.length),
    keywords: "renewals renewal due reminder term expiry تجديد تذكير" },
  { id: "crm.nudges", section: "pay", group: "sales",
    label: { en: "Quotation follow-ups", ar: "متابعة عروض الأسعار" },
    status: "live", archetype: "LF", roles: OFFICE, route: at("nudges"),
    count: count((x) => x.nudges.length), keywords: "follow up nudge " +
      "reminder unanswered quotation demo channel متابعة تذكير بلا رد" },
  { id: "crm.reports", section: "pay", group: "sales",
    label: { en: "Sales reports", ar: "تقارير المبيعات" },
    status: "live", archetype: "RP", roles: OFFICE, route: at("reports"),
    keywords: "sales reports pipeline win rate activity renewals " +
      "forecast pdf تقارير المبيعات معدل الفوز",
    blurb: "How much is in the pipeline, and what is likely to close?" },
  { id: "setup.crm-templates", section: "setup", group: "data",
    label: { en: "CRM templates", ar: "قوالب المبيعات" },
    status: "live", archetype: "ST", roles: OFFICE, noIt: true,
    route: at("templates"), keywords: "crm template stages custom " +
      "fields renewal nudge quotation sign off rules قالب مراحل حقول" },
];
