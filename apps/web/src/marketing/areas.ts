// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../nav/types";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "marketing",
  rest });

const area = (id: string, en: string, ar: string, rest: string[],
  keywords: string, more: Partial<Area> = {}): Area => ({
  id: `marketing.${id}`, section: "pay", group: "marketing",
  label: { en, ar }, status: "live", archetype: "custom",
  roles: OFFICE, route: at(...rest), keywords, ...more });

/**
 * Marketing, under its own group of the pay section (like CRM's Sales
 * group): overview, campaigns, audiences and consent, templates,
 * capture forms, tracked links, leads and attribution, events and
 * webinars, the content calendar and the performance dashboard. No
 * count: none of these is a decision in the approvals inbox, so
 * "Waiting for a decision" never moves. All of it is demo data.
 */
export const AREAS: readonly Area[] = [
  area("overview", "Marketing overview", "نظرة عامة على التسويق", [],
    "marketing overview funnel cost per lead campaigns تسويق نظرة عامة"),
  area("campaigns", "Campaigns", "الحملات", ["campaigns"],
    "campaigns email message whatsapp social post send schedule sign " +
    "off demo حملات بريد رسالة منشور جدولة"),
  area("audiences", "Audiences and consent", "الجمهور والإذن",
    ["audiences"], "audiences segments consent opt out lists crm " +
    "contacts جمهور شرائح إذن إلغاء الاشتراك"),
  area("templates", "Message templates", "قوالب الرسائل", ["templates"],
    "templates message email post wording قوالب رسائل"),
  area("forms", "Capture forms", "نماذج جمع البيانات", ["forms"],
    "forms lead capture sign up enquiry crm leads نماذج عملاء محتملون"),
  area("links", "Tracked links", "الروابط المتتبعة", ["links"],
    "utm links tracked source medium campaign روابط تتبع مصدر"),
  area("leads", "Leads and attribution", "العملاء المحتملون والإسناد",
    ["leads"], "leads attribution funnel cost per lead spend campaigns " +
    "إسناد قمع تكلفة العميل المحتمل"),
  area("events", "Events and webinars", "الفعاليات والندوات", ["events"],
    "events webinars registration attendance waiting list فعاليات ندوات " +
    "تسجيل حضور"),
  area("calendar", "Content calendar", "تقويم المحتوى", ["calendar"],
    "content calendar posts campaigns events schedule تقويم محتوى"),
  area("performance", "Performance", "الأداء", ["performance"],
    "performance social media website search seo ai assistants " +
    "answer engine demo connection dashboard أداء وسائل التواصل بحث " +
    "الذكاء الاصطناعي"),
];
