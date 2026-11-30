import { countRows, type Counts, type FileProblem, type Reason,
  type RowStatus } from "./diff";
import { cleanText, isIdText, isNameText, keyOf, looksLikeFormula,
  normaliseIban, parseDate, yearsBetween } from "./norm";
import { cellOf, readTable, type FieldWords, type Mapping, type Table }
  from "./table";

/**
 * The people file: names, ids, dates, department, job title, category
 * and bank details. Pure validation and diff; the dry run writes
 * nothing. A blank cell never changes a field (it means "not given").
 */
export type PersonField = "personId" | "nameEn" | "nameAr" | "joinedOn" |
  "dateOfBirth" | "department" | "jobTitle" | "category" | "bankName" |
  "iban";

export interface PersonFieldDef extends FieldWords {
  id: PersonField;
  required: boolean;
  /** Bank details: never shown in a log, a note or an audit line. */
  bank: boolean;
}

const w = (...x: string[]): readonly string[] => x;

export const PERSON_FIELDS: readonly PersonFieldDef[] = [
  { id: "personId", required: true, bank: false,
    words: w("id", "staffid", "staffno", "staffnumber", "employeeid",
      "employeeno", "employeenumber", "empid", "empno", "number",
      "الرقمالوظيفي", "رقمالموظف") },
  { id: "nameEn", required: false, bank: false,
    words: w("name", "nameen", "fullname", "englishname", "employeename",
      "nameenglish", "الاسمبالانجليزية") },
  { id: "nameAr", required: false, bank: false,
    words: w("namear", "arabicname", "namearabic", "الاسم",
      "الاسمبالعربية") },
  { id: "joinedOn", required: false, bank: false,
    words: w("joined", "joinedon", "joindate", "startdate", "hiredate",
      "dateofjoining", "doj", "تاريخالتعيين", "تاريخالالتحاق") },
  { id: "dateOfBirth", required: false, bank: false,
    words: w("dob", "dateofbirth", "birthdate", "birthday",
      "تاريخالميلاد") },
  { id: "department", required: false, bank: false,
    words: w("department", "dept", "division", "القسم") },
  { id: "jobTitle", required: false, bank: false,
    words: w("jobtitle", "title", "position", "designation", "role",
      "المسمىالوظيفي") },
  { id: "category", required: false, bank: false,
    words: w("category", "staffcategory", "grade", "type",
      "employeetype", "الفئة") },
  { id: "bankName", required: false, bank: true,
    words: w("bank", "bankname", "اسمالبنك", "البنك") },
  { id: "iban", required: false, bank: true,
    words: w("iban", "account", "accountnumber", "bankaccount",
      "رقمالايبان", "الايبان") },
];

export const isBankField = (f: string): boolean =>
  PERSON_FIELDS.some((x) => x.id === f && x.bank);

export type PersonValues = Partial<Record<PersonField, string>>;

/** A person the import knows: from the company file or an earlier
 * batch still standing. */
export interface KnownPerson {
  key: string;
  id: string;
  source: "demo" | "import";
  fields: PersonValues;
}

/** Lookup by any id spelling (id, staff number). */
export type KnownIndex = ReadonlyMap<string, KnownPerson>;

/** A person in the company file, as the import needs them. */
export interface DemoPerson {
  id: string;
  number: string;
  nameEn: string;
  nameAr: string;
  joinedOn: string;
  department: string;
  jobTitle: string;
}

export function knownFromDemo(people: readonly DemoPerson[]):
  Map<string, KnownPerson> {
  const out = new Map<string, KnownPerson>();
  for (const p of people) {
    const k: KnownPerson = { key: keyOf(p.id), id: p.id, source: "demo",
      fields: { personId: p.number, nameEn: p.nameEn, nameAr: p.nameAr,
        joinedOn: p.joinedOn, department: p.department,
        jobTitle: p.jobTitle } };
    out.set(keyOf(p.id), k);
    out.set(keyOf(p.number), k);
  }
  return out;
}

export interface PersonRow {
  /** 1-based among the data rows. */
  row: number;
  status: RowStatus;
  /** What the file called the person, as typed (trimmed). */
  id: string;
  /** The person's key once known (a staff id), or null. */
  key: string | null;
  reasons: Reason[];
  /** Fields that differ from what is held (a bank field is named,
   * never its value). */
  changed: PersonField[];
  /** The cleaned values given, to be written on a commit. */
  values: PersonValues;
}

export interface PeopleResult {
  problems: FileProblem[];
  rows: PersonRow[];
  counts: Counts;
}

export interface PeopleInput {
  table: Table;
  mapping: Mapping;
  known: KnownIndex;
  /** The demo's today (ISO). */
  asOf: string;
}

type Add = (code: Reason["code"], field?: string) => void;

function readText(raw: string, field: PersonField, add: Add,
  max: number): string | undefined {
  const v = cleanText(raw);
  if (v === "") return undefined;
  if (looksLikeFormula(v)) { add("formula", field); return undefined; }
  if (v.length > max) { add("bad-name", field); return undefined; }
  return v;
}

function readRow(cells: string[], m: Mapping, asOf: string,
  add: Add): PersonValues {
  const get = (f: PersonField): string => cellOf(cells, m, f);
  const v: PersonValues = {};
  for (const f of ["nameEn", "nameAr"] as const) {
    const raw = cleanText(get(f));
    if (raw === "") continue;
    if (looksLikeFormula(raw)) add("formula", f);
    else if (!isNameText(raw)) add("bad-name", f);
    else v[f] = raw;
  }
  for (const f of ["department", "jobTitle", "category", "bankName"] as
    const) {
    const t = readText(get(f), f, add, 60);
    if (t !== undefined) v[f] = t;
  }
  for (const f of ["joinedOn", "dateOfBirth"] as const) {
    const raw = cleanText(get(f));
    if (raw === "") continue;
    const d = parseDate(raw);
    if (d === null) add("bad-date", f);
    else v[f] = d;
  }
  const rawIban = cleanText(get("iban"));
  if (rawIban !== "") {
    const n = normaliseIban(rawIban);
    if (n === null) add("bad-bank", "iban");
    else v.iban = n;
  }
  const dob = v.dateOfBirth;
  if (dob !== undefined) {
    const age = yearsBetween(dob, asOf);
    if (age < 15 || age > 100) add("date-range", "dateOfBirth");
  }
  const j = v.joinedOn;
  if (j !== undefined) {
    if (j > asOf.slice(0, 4) + "-12-31" || j < "1960-01-01") {
      add("date-range", "joinedOn");
    } else if (dob !== undefined && yearsBetween(dob, j) < 14) {
      add("date-range", "joinedOn");
    }
  }
  return v;
}

/** The fields that differ from what is held. A held value that is
 * absent counts as different once the file gives one. */
function diffOf(values: PersonValues, held: PersonValues): PersonField[] {
  return PERSON_FIELDS.map((f) => f.id).filter((f) => f !== "personId" &&
    values[f] !== undefined && values[f] !== held[f]);
}

/** Dry run: row by row; nothing is written anywhere. */
export function dryRunPeople(i: PeopleInput): PeopleResult {
  const problems: FileProblem[] = [];
  if (i.table.problem !== null) problems.push({ code: i.table.problem });
  if (i.mapping["personId"] === null || i.mapping["personId"] === undefined) {
    problems.push({ code: "missing-column", field: "personId" });
  }
  if ((i.mapping["nameEn"] ?? null) === null &&
    (i.mapping["nameAr"] ?? null) === null) {
    problems.push({ code: "missing-column", field: "nameEn" });
  }
  if (problems.length > 0) {
    return { problems, rows: [], counts: countRows([]) };
  }
  const seen = new Map<string, number>();
  const rows: PersonRow[] = i.table.rows.map((r) => {
    const reasons: Reason[] = [];
    const add: Add = (code, field) => {
      reasons.push(field === undefined ? { code } : { code, field });
    };
    const id = cleanText(cellOf(r.cells, i.mapping, "personId"));
    const values = readRow(r.cells, i.mapping, i.asOf, add);
    const cols = Math.max(...Object.values(i.mapping).map((x) =>
      x === null ? 0 : x + 1), 0);
    if (r.cells.length > Math.max(cols, i.table.headers.length)) {
      add("too-many-cells");
    }
    let key: string | null = null;
    let held: KnownPerson | undefined;
    if (id === "") add("missing-id", "personId");
    else if (looksLikeFormula(id) || !isIdText(id)) add("bad-id", "personId");
    else {
      held = i.known.get(keyOf(id));
      key = held?.key ?? keyOf(id);
      const first = seen.get(key);
      if (first !== undefined) add("duplicate-in-file", "personId");
      else seen.set(key, r.row);
    }
    // A new person needs a name; a known person may be changed by
    // any other column.
    if (held === undefined && values.nameEn === undefined &&
      values.nameAr === undefined &&
      !reasons.some((x) => x.field === "nameEn" || x.field === "nameAr")) {
      add("missing-name", "nameEn");
    }
    const row: PersonRow = { row: r.row, status: "rejected", id, key,
      reasons, changed: [], values };
    if (reasons.length > 0) return row;
    if (held === undefined) return { ...row, status: "new",
      changed: diffOf(values, {}) };
    const changed = diffOf(values, held.fields);
    return { ...row, status: changed.length === 0 ? "unchanged"
      : "changed", changed };
  });
  return { problems, rows, counts: countRows(rows) };
}

/** Read text and run the dry run in one step (tests, the page). */
export const dryRunPeopleText = (text: string, mapping: Mapping,
  known: KnownIndex, asOf: string): PeopleResult =>
  dryRunPeople({ table: readTable(text), mapping, known, asOf });
