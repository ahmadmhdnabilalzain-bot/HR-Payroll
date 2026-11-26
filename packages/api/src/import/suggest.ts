import {
  IMPORT_FIELDS,
  type ColumnMapping,
  type ImportKind,
} from "@payroll/contract";

/** Lower case, no tashkeel or tatweel, runs of other chars to a space. */
export function normaliseHeader(h: string): string {
  return h.toLowerCase().replace(/[ً-ٰٟـ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const NUMBER = ["employee no", "employee number", "emp no", "staff id",
  "employee id", "emp id", "رقم الموظف"];

/** English and Arabic header names per field (Arabic NEEDS NATIVE
 * REVIEW). The field key itself always matches too. */
export const IMPORT_SYNONYMS: Record<ImportKind, Record<string, string[]>> =
{
  employees: {
    number: NUMBER,
    fullName: ["name", "full name", "employee name", "الاسم"],
    fullNameAr: ["arabic name", "name arabic", "الاسم بالعربي"],
    email: ["email", "e mail", "email address", "البريد الإلكتروني"],
    jobTitle: ["job", "job title", "title", "designation", "position",
      "المسمى الوظيفي"],
    nationality: ["nationality", "country", "الجنسية"],
    workerClass: ["class", "worker class", "employee type"],
    joiningDate: ["joined", "joining date", "date of joining",
      "start date", "doj", "تاريخ الالتحاق"],
    departmentName: ["department", "dept", "القسم"],
    managerNumber: ["manager", "manager no", "manager number",
      "reports to"],
    labourPersonId: ["labour id", "person id", "mol id", "labour card"],
    emiratesIdNumber: ["emirates id", "eid", "الهوية"],
    bankRoutingCode: ["routing", "routing code", "bank code"],
    iban: ["iban", "رقم الآيبان"],
  },
  salaries: {
    employeeNumber: NUMBER,
    componentCode: ["code", "component", "component code"],
    label: ["label", "description", "name"],
    amount: ["amount", "value", "المبلغ"],
    sifBucket: ["bucket", "sif bucket", "type"],
  },
  "leave-balances": {
    employeeNumber: NUMBER,
    leaveTypeName: ["leave type", "type", "نوع الإجازة"],
    year: ["year", "السنة"],
    remainingDays: ["remaining", "balance", "remaining days", "days"],
  },
  attendance: {
    employeeNumber: NUMBER,
    date: ["date", "day", "التاريخ"],
    clockIn: ["in", "clock in", "time in", "check in"],
    clockOut: ["out", "clock out", "time out", "check out"],
    note: ["note", "notes", "remarks"],
  },
  "payroll-results": {
    employeeNumber: NUMBER,
    basic: ["basic", "basic salary"],
    housing: ["housing", "housing allowance"],
    conveyance: ["transport", "conveyance", "transport allowance"],
    medical: ["medical"],
    passage: ["passage", "ticket"],
    otherAllowances: ["other", "other allowances", "allowances"],
    overtime: ["overtime", "ot"],
    gross: ["gross", "gross salary", "total earnings"],
    gpssaEmployee: ["gpssa", "pension"],
    totalDeductions: ["deductions", "total deductions"],
    net: ["net", "net salary", "net pay"],
  },
};

/** In field order, the first unused column matching a name or the key. */
export function suggestMapping(kind: ImportKind, headers: string[])
  : ColumnMapping {
  const norm = headers.map(normaliseHeader);
  const used = new Set<number>();
  const out: ColumnMapping = {};
  for (const field of IMPORT_FIELDS[kind]) {
    const names = new Set([field.key, ...(IMPORT_SYNONYMS[kind][field.key]
      ?? [])].map(normaliseHeader));
    const col = norm.findIndex((h, i) => !used.has(i) && names.has(h));
    if (col < 0) continue;
    used.add(col);
    out[field.key] = col;
  }
  return out;
}
