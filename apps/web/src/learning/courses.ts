// NEEDS NATIVE REVIEW: the Arabic course words are authored by Claude.
import type { Course, Path } from "./types";

const ACADEMY = "Zarqan Demo Academy";

const c = (id: string, en: string, ar: string, cat: [string, string],
  minutes: number, mandatory: boolean, validityMonths: number | null,
  passMark: number | null): Course => ({ id, title: { en, ar },
  category: { en: cat[0], ar: cat[1] }, minutes, mandatory,
  validityMonths, provider: ACADEMY, passMark });

const ORIENT: [string, string] = ["Orientation", "التعريف بالعمل"];
const COMP: [string, string] = ["Compliance", "الالتزام"];
const SAFE: [string, string] = ["Health and safety", "الصحة والسلامة"];
const TECH: [string, string] = ["Technology and security",
  "التقنية والأمن"];
const LEAD: [string, string] = ["Leadership", "القيادة"];
const SERV: [string, string] = ["Customer service", "خدمة العملاء"];
const DIGI: [string, string] = ["Digital skills", "المهارات الرقمية"];
const RISK: [string, string] = ["Finance and risk", "المالية والمخاطر"];

/** The catalogue: twelve fictional courses (no cost, no price). */
export const COURSES: readonly Course[] = [
  c("c-induction", "Bank induction", "التعريف بالبنك", ORIENT, 90, true,
    null, null),
  c("c-aml", "Anti-money-laundering refresher",
    "دورة تجديد مكافحة غسل الأموال", COMP, 75, true, 12, 80),
  c("c-data", "Customer data protection", "حماية بيانات العملاء", COMP, 45,
    true, 12, 80),
  c("c-fire", "Fire safety briefing", "إحاطة السلامة من الحريق", SAFE, 40,
    true, 12, null),
  c("c-conduct", "Code of conduct", "مدونة السلوك", COMP, 30, true, 24, 80),
  c("c-cyber", "Cyber awareness", "الوعي بالأمن السيبراني", TECH, 35, true,
    12, 75),
  c("c-sanctions", "Sanctions screening essentials",
    "أساسيات فحص العقوبات", COMP, 60, true, 12, 80),
  c("c-lead", "Leading a team", "قيادة الفريق", LEAD, 240, false, null,
    null),
  c("c-firstaid", "First aid basics", "أساسيات الإسعافات الأولية", SAFE,
    480, false, 36, null),
  c("c-service", "Customer service excellence", "التميز في خدمة العملاء",
    SERV, 120, false, null, 70),
  c("c-sheets", "Spreadsheet skills", "مهارات الجداول الإلكترونية", DIGI,
    150, false, null, 70),
  c("c-credit", "Credit risk fundamentals", "أساسيات مخاطر الائتمان", RISK,
    180, false, 24, 75),
];

/** Three paths: ordered sets of the courses above. */
export const PATHS: readonly Path[] = [
  { id: "p-joiner", title: { en: "New joiner path",
    ar: "مسار الموظف الجديد" },
  about: { en: "What every new colleague takes in the first weeks.",
    ar: "ما يأخذه كل زميل جديد في الأسابيع الأولى." },
  courseIds: ["c-induction", "c-conduct", "c-data", "c-cyber", "c-fire"] },
  { id: "p-compliance", title: { en: "Compliance essentials",
    ar: "أساسيات الالتزام" },
  about: { en: "The yearly compliance courses, in the order to take them.",
    ar: "دورات الالتزام السنوية بالترتيب الذي تؤخذ به." },
  courseIds: ["c-data", "c-aml", "c-sanctions", "c-conduct"] },
  { id: "p-leader", title: { en: "Becoming a team leader",
    ar: "أن تصبح قائد فريق" },
  about: { en: "For people about to lead others.",
    ar: "لمن هو على وشك قيادة الآخرين." },
  courseIds: ["c-lead", "c-service", "c-firstaid"] },
];

export const courseById = (id: string): Course | undefined =>
  COURSES.find((x) => x.id === id);
export const pathById = (id: string): Path | undefined =>
  PATHS.find((x) => x.id === id);
