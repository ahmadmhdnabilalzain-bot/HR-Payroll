// NEEDS NATIVE REVIEW: the Arabic group names are authored by Claude.
import type { Group, SectionId } from "./types";

const g = (section: SectionId, id: string, en: string, ar: string)
  : Group => ({ id, section, label: { en, ar } });

/**
 * The panel groups, in showing order (navigation map, section 2). A
 * group with no live area is not shown. Area packages use these ids;
 * a new group is added here by WP1 only.
 */
export const GROUPS: readonly Group[] = [
  g("people", "team", "Team", "الفريق"),
  g("people", "hiring", "Hiring", "التوظيف"),
  g("people", "moves", "Joining and leaving", "الانضمام والمغادرة"),
  g("people", "requests", "Requests and letters", "الطلبات والخطابات"),
  g("people", "papers", "Documents and visas", "المستندات والتأشيرات"),
  g("people", "compliance", "Papers and safety", "الوثائق والسلامة"),
  g("people", "growth", "Growth", "التطوير"),
  g("people", "engage", "Engagement", "المشاركة والتقدير"),
  g("people", "checks", "Checks and cases", "الفحوصات والقضايا"),
  g("people", "insight", "People insight", "رؤى الأفراد"),
  g("time", "today", "Today", "اليوم"),
  g("time", "okr", "Objectives (OKRs)", "الأهداف والنتائج الرئيسية"),
  g("time", "leave", "Leave", "الإجازات"),
  g("time", "attendance", "Attendance", "الحضور"),
  g("time", "rosters", "Rosters", "المناوبات"),
  g("time", "overtime", "Overtime", "العمل الإضافي"),
  g("time", "billing", "Project billing", "فوترة المشاريع"),
  g("time", "projects", "Projects", "المشاريع"),
  g("time", "contracts", "Contracts", "العقود"),
  g("pay", "month", "This month", "هذا الشهر"),
  g("pay", "changes", "Changes", "التغييرات"),
  g("pay", "owed", "Owed and leaving", "المستحقات والمغادرة"),
  g("pay", "controls", "Pay controls", "ضوابط الرواتب"),
  g("pay", "sales", "Sales", "المبيعات"),
  g("pay", "pos", "Point of sale", "نقطة البيع"),
  g("pay", "service", "Customer service", "خدمة العملاء"),
  g("pay", "recurring", "Recurring pay", "الأجر الدوري"),
  g("pay", "imports", "Imports and history", "الاستيراد والسجل"),
  g("reports", "pay", "Pay reports", "تقارير الرواتب"),
  g("reports", "people", "People and dashboards", "الموظفون ولوحات المتابعة"),
  g("reports", "finance", "Finance links", "روابط المالية"),
  g("reports", "analysis", "Analysis and trail", "التحليل والسجل"),
  g("reports", "insights", "Insights", "الرؤى"),
  g("reports", "process", "Process and rules", "العمليات والقواعد"),
  g("setup", "people", "People rules", "قواعد الموظفين"),
  g("setup", "time", "Time rules", "قواعد الوقت"),
  g("setup", "pay", "Pay rules", "قواعد الرواتب"),
  g("setup", "access", "Access and sign-off", "الصلاحيات والتوقيع"),
  g("setup", "connections", "Connections", "الربط"),
  g("setup", "data", "Data and company", "البيانات والشركة"),
  g("requests", "mine", "Requests", "الطلبات"),
  g("me", "mine", "Me", "أنا"),
  g("me", "messages", "Messages", "الرسائل"),
];
