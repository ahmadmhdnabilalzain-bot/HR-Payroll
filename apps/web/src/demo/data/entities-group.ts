// NEEDS NATIVE REVIEW: the Arabic names and words are authored by Claude.
import {
  MAIN_ENTITY,
  type Bi,
  type CostCentre,
  type Entity,
  type GroupEmployee,
  type MonthlyPay,
  type RateRow,
  type Ccy,
} from "../../entities/types";

/**
 * The fictional group beside the demo bank (LEDGER 24cx). Everything
 * here is invented: the licences, the establishment numbers, the
 * people. The bank itself stays the headline company; its people and
 * figures come from the demo data, never from here.
 */
const bi = (en: string, ar: string): Bi => ({ en, ar });
const cc = (code: string, en: string, ar: string): CostCentre =>
  ({ code, name: bi(en, ar) });

const BANK_FOOT = bi("Fictional company for demonstration.",
  "شركة وهمية للعرض التوضيحي.");

export const ENTITIES: readonly Entity[] = [
  { id: MAIN_ENTITY, name: bi("Zarqan Demo Bank", "بنك زرقان التجريبي"),
    licence: "CN-1000001", authority: bi("Dubai Economy and Tourism",
      "اقتصاد وسياحة دبي"), baseCcy: "AED",
    calendar: { cutOffDay: 20, payDay: 28 },
    wpsEstablishment: "0000001000001", bank: "Zarqan Demo Bank",
    letterhead: { line1: bi("Zarqan Demo Bank", "بنك زرقان التجريبي"),
      line2: bi("Demo Tower, Dubai", "برج العرض، دبي"),
      phone: "+971 4 000 0001", email: "hr@zarqan.example",
      footer: BANK_FOOT },
    costCentres: [cc("BNK-OPS", "Operations", "العمليات"),
      cc("BNK-COR", "Corporate banking", "الخدمات المصرفية للشركات")] },
  { id: "e-digital",
    name: bi("Zarqan Digital Services FZ-LLC",
      "زرقان للخدمات الرقمية ذ.م.م (منطقة حرة)"),
    licence: "FZ-2000417", authority: bi("Dubai Internet City (sample)",
      "مدينة دبي للإنترنت (مثال)"), baseCcy: "AED",
    calendar: { cutOffDay: 20, payDay: 23 },
    wpsEstablishment: "0000002000417", bank: "Zarqan Demo Bank",
    letterhead: { line1: bi("Zarqan Digital Services FZ-LLC",
      "زرقان للخدمات الرقمية ذ.م.م"),
      line2: bi("Free zone office, Dubai", "مكتب المنطقة الحرة، دبي"),
      phone: "+971 4 000 0417", email: "people@digital.zarqan.example",
      footer: BANK_FOOT },
    costCentres: [cc("DIG-ENG", "Engineering", "الهندسة"),
      cc("DIG-SUP", "Support", "الدعم")] },
  { id: "e-gulf",
    name: bi("Zarqan Gulf Services LLC", "زرقان لخدمات الخليج ذ.م.م"),
    licence: "CR-3000582", authority: bi("Commercial register, Riyadh (sample)",
      "السجل التجاري، الرياض (مثال)"), baseCcy: "SAR",
    calendar: { cutOffDay: 20, payDay: 23 },
    wpsEstablishment: "0000003000582", bank: "Zarqan Demo Bank",
    letterhead: { line1: bi("Zarqan Gulf Services LLC",
      "زرقان لخدمات الخليج ذ.م.م"),
      line2: bi("Riyadh branch office", "مكتب فرع الرياض"),
      phone: "+966 11 000 0582", email: "people@gulf.zarqan.example",
      footer: BANK_FOOT },
    costCentres: [cc("GLF-SAL", "Sales", "المبيعات"),
      cc("GLF-OPS", "Operations", "العمليات")] },
  { id: "e-india",
    name: bi("Zarqan Technology Services Pvt Ltd",
      "زرقان لخدمات التقنية المحدودة"),
    licence: "CIN-U40000PN2020",
    authority: bi("Registrar of companies, Pune (sample)",
      "مسجل الشركات، بونه (مثال)"), baseCcy: "INR",
    calendar: { cutOffDay: 20, payDay: 23 },
    wpsEstablishment: "0000004000091", bank: "Zarqan Demo Bank",
    letterhead: { line1: bi("Zarqan Technology Services Pvt Ltd",
      "زرقان لخدمات التقنية المحدودة"),
      line2: bi("Pune delivery centre", "مركز التنفيذ في بونه"),
      phone: "+91 20 0000 0091", email: "people@tech.zarqan.example",
      footer: BANK_FOOT },
    costCentres: [cc("IND-DEL", "Delivery", "التنفيذ"),
      cc("IND-QA", "Quality", "الجودة")] },
];

const pay = (ccy: Ccy, basic: number, housing: number,
  transport: number): MonthlyPay => ({ ccy,
  basic: BigInt(basic) * 100n, housing: BigInt(housing) * 100n,
  transport: BigInt(transport) * 100n });

const emp = (n: number, entityId: string, costCentre: string, en: string,
  ar: string, jobEn: string, jobAr: string, p: MonthlyPay)
  : GroupEmployee => ({ id: `grp-${String(n).padStart(3, "0")}`,
  name: bi(en, ar), job: bi(jobEn, jobAr), entityId, costCentre, pay: p });

export const GROUP_EMPLOYEES: readonly GroupEmployee[] = [
  emp(1, "e-digital", "DIG-ENG", "Rania Haddad", "رانيا حداد",
    "Engineering lead", "قائد الهندسة", pay("AED", 18000, 6000, 2000)),
  emp(2, "e-digital", "DIG-ENG", "Tomas Keller", "توماس كيلر",
    "Platform engineer", "مهندس منصات", pay("EUR", 4200, 1200, 0)),
  emp(3, "e-digital", "DIG-ENG", "Priya Nair", "بريا ناير",
    "Software engineer", "مهندسة برمجيات", pay("USD", 3800, 900, 0)),
  emp(4, "e-digital", "DIG-SUP", "Imran Qureshi", "عمران قريشي",
    "Support analyst", "محلل دعم", pay("PKR", 210000, 60000, 0)),
  emp(5, "e-digital", "DIG-SUP", "Marites Cruz", "ماريتس كروز",
    "Support analyst", "محللة دعم", pay("PHP", 72000, 12000, 0)),
  emp(6, "e-digital", "DIG-ENG", "Oliver Grant", "أوليفر غرانت",
    "Product designer", "مصمم منتجات", pay("GBP", 3100, 800, 0)),
  emp(7, "e-gulf", "GLF-SAL", "Faisal Al Harbi", "فيصل الحربي",
    "Sales manager", "مدير مبيعات", pay("SAR", 16000, 4000, 1500)),
  emp(8, "e-gulf", "GLF-SAL", "Noura Al Qahtani", "نورة القحطاني",
    "Account executive", "مسؤولة حسابات", pay("SAR", 9000, 2250, 900)),
  emp(9, "e-gulf", "GLF-OPS", "Hamza Rashid", "حمزة راشد",
    "Operations officer", "موظف عمليات", pay("SAR", 7000, 1750, 700)),
  emp(10, "e-gulf", "GLF-OPS", "Sarah Mitchell", "سارة ميتشل",
    "Regional adviser", "مستشارة إقليمية", pay("USD", 4500, 1000, 0)),
  emp(11, "e-india", "IND-DEL", "Arjun Deshpande", "أرجون ديشباندي",
    "Delivery manager", "مدير تنفيذ", pay("INR", 210000, 70000, 5000)),
  emp(12, "e-india", "IND-DEL", "Meera Kulkarni", "ميرا كولكارني",
    "Senior developer", "مطورة أولى", pay("INR", 150000, 50000, 5000)),
  emp(13, "e-india", "IND-QA", "Rohit Patil", "روهيت باتيل",
    "Test engineer", "مهندس اختبار", pay("INR", 90000, 30000, 3000)),
  emp(14, "e-india", "IND-QA", "Sana Sheikh", "سناء شيخ",
    "Test analyst", "محللة اختبار", pay("INR", 75000, 25000, 3000)),
];

/** The month the group pay is shown for (the demo's current month). */
export const GROUP_MONTH = "2026-10";

const rate = (n: number, ccy: Ccy, date: string, micro: bigint)
  : RateRow => ({ id: `RT-${String(n).padStart(4, "0")}`, ccy, date,
  rateMicro: micro, source: "Sample rate sheet (demonstration data)",
  by: "", on: date, sample: true, voided: null });

/** Sample rates: invented figures that move a little between dates, so
 * the realised difference is not zero. A person types the real ones. */
export const SAMPLE_RATES: readonly RateRow[] = [
  rate(1, "USD", "2026-10-01", 3_672_500n),
  rate(2, "USD", "2026-10-20", 3_672_500n),
  rate(3, "USD", "2026-10-23", 3_672_500n),
  rate(4, "EUR", "2026-10-01", 4_290_000n),
  rate(5, "EUR", "2026-10-20", 4_312_400n),
  rate(6, "EUR", "2026-10-23", 4_335_800n),
  rate(7, "GBP", "2026-10-01", 4_905_000n),
  rate(8, "GBP", "2026-10-20", 4_871_300n),
  rate(9, "GBP", "2026-10-23", 4_860_200n),
  rate(10, "SAR", "2026-10-01", 979_300n),
  rate(11, "SAR", "2026-10-20", 979_300n),
  rate(12, "SAR", "2026-10-23", 979_300n),
  rate(13, "INR", "2026-10-01", 43_800n),
  rate(14, "INR", "2026-10-20", 43_650n),
  rate(15, "INR", "2026-10-23", 43_410n),
  rate(16, "PKR", "2026-10-01", 13_100n),
  rate(17, "PKR", "2026-10-20", 13_040n),
  rate(18, "PKR", "2026-10-23", 13_020n),
  rate(19, "PHP", "2026-10-01", 63_000n),
  rate(20, "PHP", "2026-10-20", 62_400n),
  rate(21, "PHP", "2026-10-23", 62_700n),
];

export const entityOf = (id: string): Entity | undefined =>
  ENTITIES.find((e) => e.id === id);

/** The chart every entity uses: the group subset, in the entity's own
 * base currency. Codes follow the demo ledger's where one exists. */
export interface GroupAccount {
  code: string;
  name: Bi;
  type: "asset" | "liability" | "income" | "expense";
  normal: "debit" | "credit";
}

export const GROUP_CHART: readonly GroupAccount[] = [
  { code: "1095", name: bi("Bank settlement control", "حساب تسوية البنك"),
    type: "asset", normal: "debit" },
  { code: "1600", name: bi("Intercompany receivable",
    "ذمم مدينة بين الشركات"), type: "asset", normal: "debit" },
  { code: "2310", name: bi("Salaries payable", "رواتب مستحقة الدفع"),
    type: "liability", normal: "credit" },
  { code: "2600", name: bi("Intercompany payable",
    "ذمم دائنة بين الشركات"), type: "liability", normal: "credit" },
  { code: "4900", name: bi("Recharge income", "إيراد إعادة التحميل"),
    type: "income", normal: "credit" },
  { code: "6010", name: bi("Salary cost", "تكلفة الرواتب"),
    type: "expense", normal: "debit" },
  { code: "6900", name: bi("Recharged cost", "تكلفة معاد تحميلها"),
    type: "expense", normal: "debit" },
  { code: "7910", name: bi("Realised exchange difference",
    "فرق الصرف المحقق"), type: "expense", normal: "debit" },
];
