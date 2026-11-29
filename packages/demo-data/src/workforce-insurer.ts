import { HQ, KHALIDIYA, AL_AIN, type StaffSeed } from "./roster-data";
import type { CaseTag, DeptCode, Gender } from "./types";
import type { WorkforceSeed } from "./workforce";

/**
 * The insurer workforce (tenant-configuration spec, step 5): the same
 * 31 seats as the default workforce, slot for slot (see workforce.ts), with an
 * insurer's own people, titles, departments, offices and pay bands.
 * FICTIONAL: names are common first and family names put together for
 * the demo; any match with a real person is chance. No Arabic names are
 * written (Arabic stays off until a native review).
 */
const p = (name: string, g: "f" | "m", nationality: string,
  birthYear: number, dept: DeptCode, job: string, grade: number,
  location: string, tag?: CaseTag): StaffSeed => ({ name, nameAr: null,
  nationality, birthYear, dept, job, grade, location,
  gender: (g === "f" ? "female" : "male") satisfies Gender,
  ...(tag === undefined ? {} : { tag }) });

const STAFF: readonly StaffSeed[] = [
  p("Tariq Al Muhairi", "m", "AE", 1972, "exec", "general-manager", 10, HQ),
  p("Dina Haddadin", "f", "JO", 1991, "exec", "executive-assistant", 3,
    HQ),
  p("Reem Al Falasi", "f", "AE", 1984, "retail", "branch-manager", 7,
    KHALIDIYA),
  p("Sultan Al Mansoori", "m", "AE", 1987, "retail", "branch-manager", 7,
    AL_AIN),
  p("Liza Fernandez", "f", "PH", 1990, "retail",
    "customer-service-officer", 3, KHALIDIYA, "unpaid-leave"),
  p("Hind Al Blooshi", "f", "AE", 1995, "retail",
    "customer-service-officer", 3, AL_AIN),
  p("Sana Qureshi", "f", "PK", 1994, "retail", "teller", 2, KHALIDIYA,
    "loan-over-cap"),
  p("Obaid Al Neyadi", "m", "AE", 1997, "retail", "teller", 2,
    KHALIDIYA),
  p("Meera Pillai", "f", "IN", 1998, "retail", "teller", 1, AL_AIN,
    "probation"),
  p("Alia Al Shehhi", "f", "AE", 2000, "retail", "teller", 1, AL_AIN),
  p("Majed Al Qubaisi", "m", "AE", 1979, "corp", "head-of-corporate", 9,
    HQ),
  p("Tamer Fouad", "m", "EG", 1983, "corp", "relationship-manager", 7, HQ,
    "back-pay"),
  p("Shaikha Al Remeithi", "f", "AE", 1989, "corp",
    "relationship-manager", 7, HQ),
  p("Oliver Hartley", "m", "GB", 1981, "corp", "relationship-manager", 7,
    HQ, "leaver"),
  p("Wadha Al Ameri", "f", "AE", 1993, "corp", "relationship-officer", 5,
    HQ),
  p("Suresh Kulkarni", "m", "IN", 1982, "ops", "operations-manager", 7,
    HQ),
  p("Paolo Dizon", "m", "PH", 1988, "ops", "payments-officer", 3, HQ,
    "overtime"),
  p("Imran Chowdhury", "m", "BD", 1990, "ops", "payments-officer", 3, HQ),
  p("Salama Al Hosani", "f", "AE", 1996, "ops", "operations-officer", 3,
    HQ),
  p("Chaminda Silva", "m", "LK", 1986, "ops", "archive-clerk", 1, HQ),
  p("Rima Nassar", "f", "LB", 1985, "credit", "credit-risk-manager", 8,
    HQ),
  p("Faisal Al Tunaiji", "m", "AE", 1991, "credit", "credit-analyst", 5,
    HQ),
  p("Neha Kapoor", "f", "IN", 1992, "credit", "credit-analyst", 5, HQ,
    "missing-iban"),
  p("Maitha Al Marzooqi", "f", "AE", 1988, "compliance",
    "compliance-officer", 6, HQ),
  p("Hossam Gamal", "m", "EG", 1990, "compliance", "aml-analyst", 5, HQ),
  p("Elie Saliba", "m", "LB", 1982, "fin", "finance-manager", 8, HQ),
  p("Hamad Al Yammahi", "m", "AE", 1993, "fin", "accountant", 4, HQ,
    "iban-typo"),
  p("Ruqaya Al Hashemi", "f", "AE", 1985, "hr", "hr-manager", 8, HQ),
  p("Esther Mutua", "f", "KE", 1993, "hr", "hr-officer", 4, HQ),
  p("Rohan Deshmukh", "m", "IN", 1983, "it", "it-manager", 8, HQ,
    "night-overtime"),
  p("Hannah Brooks", "f", "GB", 1992, "it", "systems-engineer", 5, HQ),
];

const AED = (n: number): bigint => BigInt(n) * 100n;
const table = (...v: number[]): Record<number, bigint> =>
  Object.fromEntries(v.map((n, i) => [i + 1, AED(n)]));

export const INSURER: WorkforceSeed = {
  id: "insurer",
  companyId: "co-demo-insurer",
  staff: STAFF,
  gradeBasic: table(5000, 6500, 8500, 11500, 15500, 21000, 28000, 37000,
    50000, 68000),
  gradeTransport: table(700, 900, 1100, 1300, 1600, 2100, 2600, 3100,
    3600, 4200),
  labels: {
    "dept.retail": "Sales and offices",
    "dept.corp": "Corporate underwriting",
    "dept.ops": "Claims and operations",
    "dept.credit": "Risk and actuarial",
    "location.br-khalidiya": "Deira office, Dubai",
    "location.br-al-ain": "Al Quoz office, Dubai",
    "job.branch-manager": "Office manager",
    "job.customer-service-officer": "Customer care officer",
    "job.teller": "Policy servicing officer",
    "job.head-of-corporate": "Head of underwriting",
    "job.relationship-manager": "Senior underwriter",
    "job.relationship-officer": "Underwriter",
    "job.payments-officer": "Claims payments officer",
    "job.operations-officer": "Claims handler",
    "job.archive-clerk": "Records clerk",
    "job.credit-risk-manager": "Risk and actuarial manager",
    "job.credit-analyst": "Actuarial analyst",
    "job.aml-analyst": "Fraud analyst",
  },
  terms: { coreSystem: "a policy administration system",
    coreUpgrade: "Policy system upgrade" },
  placeHq: true,
};
