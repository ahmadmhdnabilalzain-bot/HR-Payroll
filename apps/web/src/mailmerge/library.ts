// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Localized } from "../demo/data/types";
import type { RequestTypeId } from "../demo/data/signing-types";

/**
 * The sample templates of the library: fictional wording to start from.
 * They are samples, not advice: every card says "Sample wording, check
 * with your lawyer", and nothing here claims a letter meets any rule.
 * Who signs comes from the Who-signs table by `signing` (the owner's
 * ruling: the employee never picks who signs, each letter type has its
 * own authority). The closest existing rule is named on the card.
 */
export type Category = "offer" | "contract" | "warning" | "certificate" |
  "onboarding" | "general";

export const CATEGORIES: readonly Category[] = ["offer", "contract",
  "warning", "certificate", "onboarding", "general"];

export const CATEGORY_LABEL: Record<Category, Localized> = {
  offer: { en: "Offer", ar: "عرض عمل" },
  contract: { en: "Contract change", ar: "تعديل العقد" },
  warning: { en: "Warning", ar: "إنذار" },
  certificate: { en: "Certificate", ar: "شهادة" },
  onboarding: { en: "Onboarding", ar: "التعيين" },
  general: { en: "General", ar: "عام" },
};

export interface Sample {
  id: string;
  category: Category;
  name: Localized;
  summary: Localized;
  signing: RequestTypeId;
  body: Localized;
  addressee: Localized;
}

const to = (en: string, ar: string): Localized => ({ en, ar });

export const SAMPLES: readonly Sample[] = [
  { id: "lib-offer", category: "offer", signing: "hiring",
    name: to("Offer of employment", "عرض عمل"),
    summary: to("Role, start date and manager for a new joiner.",
      "الوظيفة وتاريخ المباشرة والمدير لموظف جديد."),
    addressee: to("{{name}}", "{{name}}"),
    body: to("Dear {{first_name}},\n\n{{company}} is pleased to offer you " +
      "the position of {{job_title}} in {{department}}, reporting to " +
      "{{manager}}. Your start date is {{start_date}}.\n\nPlease sign " +
      "and return this letter to confirm. We look forward to working " +
      "with you.",
    "عزيزي {{first_name}}،\n\nيسر {{company}} أن تعرض عليك وظيفة " +
      "{{job_title}} في {{department}}، وتتبع {{manager}}. تاريخ " +
      "مباشرتك {{start_date}}.\n\nيرجى توقيع هذا الخطاب وإعادته " +
      "للتأكيد. نتطلع إلى العمل معك.") },
  { id: "lib-title-change", category: "contract", signing: "visa-letter",
    name: to("Change of job title", "تغيير المسمى الوظيفي"),
    summary: to("Confirms a new title and reporting line.",
      "يؤكد المسمى الجديد والمدير المباشر."),
    addressee: to("{{name}}", "{{name}}"),
    body: to("Dear {{first_name}},\n\nFrom {{today}} your job title is " +
      "{{job_title}} in {{department}}, grade {{grade}}. You report to " +
      "{{manager}}. All other terms of your contract stay as they are.",
    "عزيزي {{first_name}}،\n\nاعتباراً من {{today}} يصبح مسماك " +
      "الوظيفي {{job_title}} في {{department}}، {{grade}}. وتتبع " +
      "{{manager}}. وتبقى بقية شروط عقدك كما هي.") },
  { id: "lib-pay-change", category: "contract", signing: "visa-letter",
    name: to("Pay change notice", "إشعار تغيير الأجر"),
    summary: to("Shows the new monthly salary (HR and General manager).",
      "يعرض الراتب الشهري الجديد (للموارد البشرية والمدير العام)."),
    addressee: to("{{name}}", "{{name}}"),
    body: to("Dear {{first_name}},\n\nFrom {{today}} your monthly " +
      "salary is {{monthly_salary}}. Your other terms stay as they are.",
    "عزيزي {{first_name}}،\n\nاعتباراً من {{today}} يصبح راتبك " +
      "الشهري {{monthly_salary}}. وتبقى بقية شروطك كما هي.") },
  { id: "lib-warning", category: "warning", signing: "noc",
    name: to("Written warning", "إنذار كتابي"),
    summary: to("A plain first written warning to complete by hand.",
      "إنذار كتابي أول بسيط يكمله المسؤول يدوياً."),
    addressee: to("{{name}}", "{{name}}"),
    body: to("Dear {{first_name}},\n\nThis letter is a written warning " +
      "issued on {{today}}. The matter is set out below.\n\n[Describe " +
      "the matter here.]\n\nPlease speak to {{manager}} or HR if you " +
      "wish to discuss it.",
    "عزيزي {{first_name}}،\n\nهذا الخطاب إنذار كتابي صادر بتاريخ " +
      "{{today}}. وتفاصيل الأمر أدناه.\n\n[اكتب تفاصيل الأمر هنا.]\n\n" +
      "يرجى التواصل مع {{manager}} أو الموارد البشرية لمناقشته.") },
  { id: "lib-salary-cert", category: "certificate", signing:
    "salary-certificate", name: to("Salary certificate",
    "شهادة راتب"), summary: to("Confirms employment and monthly " +
    "salary (HR and General manager).", "تؤكد العمل والراتب الشهري " +
    "(للموارد البشرية والمدير العام)."),
  addressee: to("To whom it may concern", "إلى من يهمه الأمر"),
  body: to("This is to confirm that {{name}}, employee number " +
    "{{employee_number}}, has worked at {{company}} since " +
    "{{start_date}} as {{job_title}}. Their monthly salary is " +
    "{{monthly_salary}}.\n\nIssued on {{today}} at their request.",
  "نفيد بأن {{name}}، الرقم الوظيفي {{employee_number}}، يعمل لدى " +
    "{{company}} منذ {{start_date}} بوظيفة {{job_title}}. وراتبه " +
    "الشهري {{monthly_salary}}.\n\nصدر بتاريخ {{today}} بناءً على " +
    "طلبه.") },
  { id: "lib-experience", category: "certificate", signing: "experience",
    name: to("Experience certificate", "شهادة خبرة"),
    summary: to("Role and dates, signed by HR.",
      "الوظيفة والتواريخ، بتوقيع الموارد البشرية."),
    addressee: to("To whom it may concern", "إلى من يهمه الأمر"),
    body: to("This is to confirm that {{name}} has worked at " +
      "{{company}} since {{start_date}} as {{job_title}} in " +
      "{{department}}.\n\nIssued on {{today}}.",
    "نفيد بأن {{name}} يعمل لدى {{company}} منذ {{start_date}} " +
      "بوظيفة {{job_title}} في {{department}}.\n\nصدر بتاريخ " +
      "{{today}}.") },
  { id: "lib-welcome", category: "onboarding", signing:
    "employment-proof", name: to("Welcome letter", "خطاب ترحيب"),
  summary: to("A first-day welcome with manager and branch.",
    "ترحيب باليوم الأول مع المدير والفرع."),
  addressee: to("{{name}}", "{{name}}"),
  body: to("Dear {{first_name}},\n\nWelcome to {{company}}. On " +
    "{{start_date}} please report to our {{branch}} branch. " +
    "{{manager}} will meet you and show you around.",
  "عزيزي {{first_name}}،\n\nأهلاً بك في {{company}}. يرجى الحضور " +
    "في {{start_date}} إلى فرع {{branch}}. وسيستقبلك {{manager}}.") },
  { id: "lib-proof", category: "general", signing: "employment-proof",
    name: to("Proof of employment", "إثبات عمل"),
    summary: to("A short confirmation of the job, signed by HR.",
      "تأكيد قصير للوظيفة، بتوقيع الموارد البشرية."),
    addressee: to("To whom it may concern", "إلى من يهمه الأمر"),
    body: to("{{name}} ({{employee_number}}) works at {{company}} as " +
      "{{job_title}} in {{department}}, and joined on {{start_date}}.",
    "{{name}} ({{employee_number}}) يعمل لدى {{company}} بوظيفة " +
      "{{job_title}} في {{department}}، وانضم بتاريخ {{start_date}}.") },
];

export const sampleById = (id: string): Sample | undefined =>
  SAMPLES.find((x) => x.id === id);
