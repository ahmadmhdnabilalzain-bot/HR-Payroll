import { HQ, KHALIDIYA, AL_AIN, type StaffSeed } from "./roster-data";
import type { CaseTag, DeptCode, Gender } from "./types";
import type { WorkforceSeed } from "./workforce";

/**
 * The contractor workforce (tenant-configuration spec, step 5): the
 * same 31 seats as the default workforce, slot for slot (see
 * workforce.ts), with a contractor's people, titles, departments,
 * yard, site and pay bands. The site crews sit where the default
 * workforce's counter staff sit. FICTIONAL: names are common first
 * and family names put together for the demo; any match with a real
 * person is chance. No Arabic names are written.
 */
const p = (name: string, g: "f" | "m", nationality: string,
  birthYear: number, dept: DeptCode, job: string, grade: number,
  location: string, tag?: CaseTag): StaffSeed => ({ name, nameAr: null,
  nationality, birthYear, dept, job, grade, location,
  gender: (g === "f" ? "female" : "male") satisfies Gender,
  ...(tag === undefined ? {} : { tag }) });

const STAFF: readonly StaffSeed[] = [
  p("Zayed Al Ali", "m", "AE", 1970, "exec", "general-manager", 10, HQ),
  p("Rania Khalaf", "f", "JO", 1989, "exec", "executive-assistant", 3,
    HQ),
  p("Shamsa Al Junaibi", "f", "AE", 1986, "retail", "branch-manager", 7,
    KHALIDIYA),
  p("Rashed Al Naqbi", "m", "AE", 1985, "retail", "branch-manager", 7,
    AL_AIN),
  p("Joy Villanueva", "f", "PH", 1991, "retail",
    "customer-service-officer", 3, KHALIDIYA, "unpaid-leave"),
  p("Khawla Al Hefeiti", "f", "AE", 1994, "retail",
    "customer-service-officer", 3, AL_AIN),
  p("Farah Yousuf", "f", "PK", 1993, "retail", "teller", 2, KHALIDIYA,
    "loan-over-cap"),
  p("Hazza Al Dhanhani", "m", "AE", 1996, "retail", "teller", 2,
    KHALIDIYA),
  p("Divya Warrier", "f", "IN", 1998, "retail", "teller", 1, AL_AIN,
    "probation"),
  p("Mouza Al Teneiji", "f", "AE", 1999, "retail", "teller", 1, AL_AIN),
  p("Saif Al Awadhi", "m", "AE", 1978, "corp", "head-of-corporate", 9,
    HQ),
  p("Mostafa Salem", "m", "EG", 1982, "corp", "relationship-manager", 7,
    HQ, "back-pay"),
  p("Amna Al Rumaithi", "f", "AE", 1988, "corp", "relationship-manager",
    7, HQ),
  p("Daniel Fraser", "m", "GB", 1980, "corp", "relationship-manager", 7,
    HQ, "leaver"),
  p("Aysha Al Bedwawi", "f", "AE", 1992, "corp", "relationship-officer",
    5, HQ),
  p("Mahesh Iyengar", "m", "IN", 1981, "ops", "operations-manager", 7,
    HQ),
  p("Ramon Cabrera", "m", "PH", 1987, "ops", "payments-officer", 3, HQ,
    "overtime"),
  p("Shafiq Alam", "m", "BD", 1989, "ops", "payments-officer", 3, HQ),
  p("Hana Al Rashdi", "f", "AE", 1995, "ops", "operations-officer", 3,
    HQ),
  p("Nuwan Fernando", "m", "LK", 1985, "ops", "archive-clerk", 1, HQ),
  p("Dalal Mansour", "f", "LB", 1984, "credit", "credit-risk-manager", 8,
    HQ),
  p("Yaqoob Al Obeidli", "m", "AE", 1990, "credit", "credit-analyst", 5,
    HQ),
  p("Deepa Krishnan", "f", "IN", 1991, "credit", "credit-analyst", 5, HQ,
    "missing-iban"),
  p("Salma Al Kharji", "f", "AE", 1987, "compliance",
    "compliance-officer", 6, HQ),
  p("Walid Mostafa", "m", "EG", 1989, "compliance", "aml-analyst", 5, HQ),
  p("Tony Khalil", "m", "LB", 1981, "fin", "finance-manager", 8, HQ),
  p("Khalfan Al Shamisi", "m", "AE", 1992, "fin", "accountant", 4, HQ,
    "iban-typo"),
  p("Asma Al Katheeri", "f", "AE", 1984, "hr", "hr-manager", 8, HQ),
  p("Beatrice Wambui", "f", "KE", 1992, "hr", "hr-officer", 4, HQ),
  p("Anil Chaudhary", "m", "IN", 1982, "it", "it-manager", 8, HQ,
    "night-overtime"),
  p("Megan Doyle", "f", "GB", 1991, "it", "systems-engineer", 5, HQ),
];

const AED = (n: number): bigint => BigInt(n) * 100n;
const table = (...v: number[]): Record<number, bigint> =>
  Object.fromEntries(v.map((n, i) => [i + 1, AED(n)]));

export const CONSTRUCTION: WorkforceSeed = {
  id: "construction",
  companyId: "co-demo-contractor",
  staff: STAFF,
  gradeBasic: table(1500, 2000, 2800, 3800, 5200, 7000, 9500, 13000,
    18000, 27000),
  gradeTransport: table(300, 300, 400, 400, 500, 600, 800, 1000, 1200,
    1500),
  labels: {
    "dept.retail": "Site crews",
    "dept.corp": "Projects and estimating",
    "dept.ops": "Plant and logistics",
    "dept.credit": "Procurement",
    "dept.compliance": "Safety and quality",
    "location.br-khalidiya": "Industrial Area yard",
    "location.br-al-ain": "Project site, Al Dhaid",
    "job.branch-manager": "Site manager",
    "job.customer-service-officer": "Site administrator",
    "job.teller": "Site worker",
    "job.head-of-corporate": "Head of projects",
    "job.relationship-manager": "Project manager",
    "job.relationship-officer": "Quantity surveyor",
    "job.operations-manager": "Plant and logistics manager",
    "job.payments-officer": "Site coordinator",
    "job.operations-officer": "Foreman",
    "job.archive-clerk": "Document controller",
    "job.credit-risk-manager": "Procurement manager",
    "job.credit-analyst": "Procurement officer",
    "job.compliance-officer": "Safety officer",
    "job.aml-analyst": "Quality inspector",
  },
  terms: { coreSystem: "a project management system",
    coreUpgrade: "Project system upgrade" },
  placeHq: true,
};
