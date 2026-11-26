import {
  IMPORT_FIELDS,
  type ColumnMapping,
  type FindingCode,
  type ImportField,
  type ImportFinding,
  type ImportKind,
} from "@payroll/contract";
import {
  echoValue,
  readCountry,
  readDate,
  readEmail,
  readEmiratesId,
  readEnum,
  readIban,
  readInt,
  readMoney,
  readPersonId,
  readRouting,
  readTime,
  type Read,
} from "./values";

export type Value = string | bigint | number | null;

/** One row's cells read by field type (internal). */
export interface ReadRow {
  row: number;
  values: Record<string, Value>;
  findings: ImportFinding[];
  hasError: boolean;
}

const WHAT: Partial<Record<FindingCode, string>> = {
  INVALID_DATE: "is not a real date (use YYYY-MM-DD or DD/MM/YYYY)",
  INVALID_MONEY: "is not an amount like 4000.00",
  NEGATIVE_AMOUNT: "is below zero",
  INVALID_INT: "is not a whole number in range",
  INVALID_ENUM: "is not one of the allowed values",
  INVALID_EMAIL: "is not an email address",
  INVALID_COUNTRY: "is not a two-letter country code",
  INVALID_TIME: "is not a time like 09:00",
};

/** A finding; sensitive fields never echo the cell. */
export function finding(row: number, column: number | null,
  field: ImportField | null, code: FindingCode,
  severity: "error" | "warning", message: string): ImportFinding {
  return { row, column, field: field?.key ?? null, code, severity,
    message };
}

function readOne(f: ImportField, s: string): Read<Value> {
  switch (f.type) {
    case "date": return readDate(s);
    case "money": return readMoney(s);
    case "int": return f.key === "year" ? readInt(s, 2000, 2100)
      : readInt(s, 0, 366);
    case "enum": return readEnum(s, f.enumValues ?? []);
    case "email": return readEmail(s);
    case "country": return readCountry(s);
    case "iban": return readIban(s);
    case "routing": return readRouting(s);
    case "personId": return readPersonId(s);
    case "emiratesId": return readEmiratesId(s);
    case "time": return readTime(s);
    default: return { ok: true, value: s.slice(0, 1000) };
  }
}

function badMessage(f: ImportField, code: FindingCode, cell: string) {
  if (f.sensitive) return `The ${f.label.toLowerCase()} is not valid.`;
  return `${echoValue(cell)} ${WHAT[code] ?? "is not valid"}.`;
}

function warnMessage(f: ImportField, r: { warning?: FindingCode;
  note?: string }): string {
  if (r.warning === "IBAN_CHECKSUM") {
    return "The IBAN check digits do not match. Check the IBAN.";
  }
  return `The ${f.label.toLowerCase()} was ${r.note ?? "read"}.`;
}

/** Reads every mapped field; an empty optional cell is null. */
export function readRow(kind: ImportKind, rowNumber: number,
  cells: string[], m: ColumnMapping): ReadRow {
  const out: ReadRow = { row: rowNumber, values: {}, findings: [],
    hasError: false };
  for (const f of IMPORT_FIELDS[kind]) {
    const col = m[f.key];
    if (col === undefined) continue;
    const cell = cells[col] ?? "";
    if (cell === "") {
      out.values[f.key] = null;
      if (f.required) {
        out.findings.push(finding(rowNumber, col + 1, f, "REQUIRED_MISSING",
          "error", `${f.label} is required.`));
        out.hasError = true;
      }
      continue;
    }
    const r = readOne(f, cell);
    if (!r.ok) {
      out.findings.push(finding(rowNumber, col + 1, f, r.code, "error",
        badMessage(f, r.code, cell)));
      out.hasError = true;
      continue;
    }
    out.values[f.key] = r.value;
    if (r.warning !== undefined) {
      out.findings.push(finding(rowNumber, col + 1, f, r.warning,
        "warning", warnMessage(f, r)));
    }
  }
  return out;
}

/** The mapped column (1-based) of a field, or null. */
export const colOf = (m: ColumnMapping, key: string) =>
  m[key] === undefined ? null : m[key]! + 1;

export const fieldOf = (kind: ImportKind, key: string) =>
  IMPORT_FIELDS[kind].find((f) => f.key === key) ?? null;
