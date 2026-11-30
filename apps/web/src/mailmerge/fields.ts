import type { DemoData, Localized } from "../demo/data/types";
import { formatDate, formatMoney } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { Role } from "../demo/state";
import { maySeePay } from "../asks/model";

/**
 * The merge fields: what a template may name, with a label in both
 * languages and where the value comes from (the people data the product
 * already holds). Pay is its own group: the pay field is known only to
 * HR and the General manager, and a letter never carries the figure as
 * text (generation writes the placeholder that draws Money, which Hide
 * amounts masks). A value the record does not have is `null`, so the
 * engine shows it as missing.
 */
export type FieldGroup = "person" | "job" | "dates" | "company" | "pay";

export interface FieldDef {
  key: string;
  group: FieldGroup;
  label: Localized;
  /** Pay: HR and the General manager only. */
  pay?: true;
}

const f = (key: string, group: FieldGroup, en: string, ar: string,
  pay?: true): FieldDef => ({ key, group, label: { en, ar },
  ...(pay === undefined ? {} : { pay }) });

export const FIELDS: readonly FieldDef[] = [
  f("name", "person", "Full name", "الاسم الكامل"),
  f("first_name", "person", "First name", "الاسم الأول"),
  f("employee_number", "person", "Employee number", "الرقم الوظيفي"),
  f("nationality", "person", "Nationality", "الجنسية"),
  f("email", "person", "Work email", "البريد الإلكتروني للعمل"),
  f("job_title", "job", "Job title", "المسمى الوظيفي"),
  f("department", "job", "Department", "الإدارة"),
  f("manager", "job", "Line manager", "المدير المباشر"),
  f("grade", "job", "Grade", "الدرجة"),
  f("branch", "job", "Branch", "الفرع"),
  f("start_date", "dates", "Start date", "تاريخ المباشرة"),
  f("probation_end", "dates", "Probation ends", "نهاية فترة التجربة"),
  f("today", "dates", "Letter date", "تاريخ الخطاب"),
  f("company", "company", "Company", "الشركة"),
  f("monthly_salary", "pay", "Monthly salary", "الراتب الشهري", true),
];

export const GROUP_LABEL: Record<FieldGroup, Localized> = {
  person: { en: "Person", ar: "الشخص" },
  job: { en: "Job", ar: "الوظيفة" },
  dates: { en: "Dates", ar: "التواريخ" },
  company: { en: "Company", ar: "الشركة" },
  pay: { en: "Pay (HR and General manager)",
    ar: "الأجر (الموارد البشرية والمدير العام)" },
};

/** The pay fields, which a letter writes as a placeholder. */
export const PAY_KEYS: readonly string[] = FIELDS.filter((x) => x.pay)
  .map((x) => x.key);

/** May this role use pay fields at all (never IT, never a manager)? */
export const mayUsePay = (role: Role): boolean =>
  role === "hr" || role === "gm";

/** The fields this role may name in a template. */
export const fieldsFor = (role: Role): readonly FieldDef[] =>
  FIELDS.filter((x) => x.pay === undefined || mayUsePay(role));

export const knownKeys = (role: Role): string[] =>
  fieldsFor(role).map((x) => x.key);

const grade = (n: number, lang: Lang): string =>
  lang === "ar" ? `الدرجة ${n}` : `Grade ${n}`;

const nation = (code: string, lang: Lang): string => {
  try {
    return new Intl.DisplayNames([lang], { type: "region" }).of(code) ??
      code;
  } catch { return code; }
};

/**
 * The values for one person in one language. Every key of FIELDS is
 * present; a value the record lacks is null. The pay value is worked
 * out only when the role may see this person's pay.
 */
export function valuesFor(d: DemoData, role: Role, personId: string,
  lang: Lang): Record<string, string | null> | null {
  const p = d.people.person(personId);
  if (p === null) return null;
  const boss = d.people.person(p.approverId);
  const pay = mayUsePay(role) && maySeePay(d, role, personId)
    ? formatMoney(d.signing.record(personId).monthlySalary, lang) : null;
  return {
    name: p.name[lang], first_name: p.name[lang].split(" ")[0] ?? null,
    employee_number: p.number, nationality: nation(p.nationality, lang),
    email: p.email === "" ? null : p.email,
    job_title: p.role[lang], department: p.department[lang],
    manager: boss === null ? null : boss.name[lang],
    grade: grade(p.grade, lang), branch: p.branch[lang],
    start_date: formatDate(p.joinedOn, lang),
    probation_end: p.probationEndsOn === null ? null
      : formatDate(p.probationEndsOn, lang),
    today: formatDate(d.signing.asOf, lang),
    company: d.companyName[lang], monthly_salary: pay,
  };
}
