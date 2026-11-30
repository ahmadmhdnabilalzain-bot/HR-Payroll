import type { Cycle, Plan, PlanTax } from "./model";

/**
 * Industry templates are DATA, not code (contract rule 5): a template is a
 * plain constant that names the plans a business of that kind sells, the
 * usual term, and the renewal reminder. Adding a client type is adding a
 * constant here; `validateTemplate` is the schema check, and the unit test
 * runs a fifth template, written as data alone, through the whole flow.
 * Prices are fictional demo figures.
 */
export interface PlanSeed {
  key: string;
  name: string;
  nameAr: string;
  cycle: Cycle;
  /** Net price per cycle in whole fils. */
  price: number;
  termMonths: number;
  taxCode: PlanTax;
}

export interface SubsTemplate {
  id: string;
  name: string;
  nameAr: string;
  /** What is being sold, in a few words. */
  offer: string;
  offerAr: string;
  /** Remind this many days before a term ends. */
  remindDays: number;
  /** Who owns the renewal. */
  ownerRole: "hr" | "gm";
  plans: readonly PlanSeed[];
}

const p = (key: string, name: string, nameAr: string, cycle: Cycle,
  price: number, termMonths: number, taxCode: PlanTax = "SR"): PlanSeed =>
  ({ key, name, nameAr, cycle, price, termMonths, taxCode });

export const TEMPLATES: readonly SubsTemplate[] = [
  { id: "facilities", name: "Facilities contracts",
    nameAr: "عقود إدارة المرافق", offer: "Cleaning, maintenance and security",
    offerAr: "النظافة والصيانة والأمن", remindDays: 30, ownerRole: "gm",
    plans: [
      p("clean-q", "Cleaning, quarterly", "النظافة، ربع سنوي", "quarterly",
        4_500_000, 12),
      p("maint-m", "Maintenance round, monthly", "جولة الصيانة، شهري",
        "monthly", 850_000, 12),
      p("secure-a", "Security cover, annual", "الحراسة الأمنية، سنوي",
        "annual", 9_600_000, 12)] },
  { id: "gym", name: "Gym and club membership",
    nameAr: "اشتراكات النوادي الرياضية", offer: "Memberships by tier",
    offerAr: "اشتراكات حسب الفئة", remindDays: 30, ownerRole: "hr",
    plans: [
      p("gold-m", "Gold membership, monthly", "العضوية الذهبية، شهري",
        "monthly", 180_000, 12),
      p("silver-m", "Silver membership, monthly", "العضوية الفضية، شهري",
        "monthly", 95_000, 12),
      p("gold-a", "Gold membership, annual", "العضوية الذهبية، سنوي",
        "annual", 1_800_000, 12)] },
  { id: "insurance-renewal", name: "Insurance policy renewals",
    nameAr: "تجديد الوثائق التأمينية", offer: "Policies renewed each year",
    offerAr: "وثائق تجدد كل عام", remindDays: 30, ownerRole: "hr",
    plans: [
      p("fleet-a", "Fleet motor policy, annual", "وثيقة مركبات الأسطول، سنوي",
        "annual", 1_850_000, 12),
      p("medical-q", "Group medical policy, quarterly",
        "وثيقة التأمين الطبي الجماعي، ربع سنوي", "quarterly", 3_200_000, 12),
      p("property-a", "Property policy, annual", "وثيقة الممتلكات، سنوي",
        "annual", 1_200_000, 12)] },
  { id: "software", name: "Software service",
    nameAr: "خدمة البرمجيات", offer: "Hosted software by plan",
    offerAr: "برمجيات مستضافة حسب الباقة", remindDays: 30, ownerRole: "gm",
    plans: [
      p("team-m", "Team plan, monthly", "باقة الفريق، شهري", "monthly",
        240_000, 12),
      p("business-a", "Business plan, annual", "باقة الأعمال، سنوي", "annual",
        2_400_000, 24),
      p("enterprise-a", "Enterprise plan, annual", "باقة المؤسسات، سنوي",
        "annual", 7_200_000, 36)] },
];

export const planId = (templateId: string, key: string): string =>
  `tpl-${templateId}-${key}`;

/** The template plans as the contract screens read them. */
export const TEMPLATE_PLANS: readonly Plan[] = TEMPLATES.flatMap((t) =>
  t.plans.map((x): Plan => ({ id: planId(t.id, x.key), name: x.name,
    nameAr: x.nameAr, cycle: x.cycle, price: x.price,
    termMonths: x.termMonths, taxCode: x.taxCode, templateId: t.id })));

export type TemplateWhy = "id" | "name" | "plans" | "price" | "term" |
  "remind" | "dupe";

/** The schema check: why a template is refused, or null. */
export function validateTemplate(t: SubsTemplate): TemplateWhy | null {
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(t.id)) return "id";
  if (t.name.trim() === "" || t.nameAr.trim() === "") return "name";
  if (t.plans.length === 0) return "plans";
  if (!Number.isSafeInteger(t.remindDays) || t.remindDays < 0 ||
    t.remindDays > 365) return "remind";
  const keys = new Set<string>();
  for (const x of t.plans) {
    if (keys.has(x.key)) return "dupe";
    keys.add(x.key);
    if (!Number.isSafeInteger(x.price) || x.price <= 0) return "price";
    if (!Number.isSafeInteger(x.termMonths) || x.termMonths < 1 ||
      x.termMonths > 120) return "term";
    if (x.name.trim() === "" || x.nameAr.trim() === "") return "name";
  }
  return null;
}

export const templateOf = (id: string): SubsTemplate | undefined =>
  TEMPLATES.find((t) => t.id === id);
