import { createHash } from "node:crypto";
import {
  PACK_STATEMENT,
  SIF_STATEMENT,
  VERIFY_STATEMENT,
  type PackPart,
} from "@payroll/contract";
import { toCsv } from "../http/csv";
import type { ZipEntry } from "../export/zip";

/**
 * Pure: the inspection pack's files from loaded rows and rendered
 * PDFs (Plan 11 Task 9 layout). Every number comes from a stored
 * record; the pack states no legal conclusion.
 */
export interface PackData {
  companyName: string;
  from: string;
  to: string;
  parts: PackPart[];
  employeeCount: number;
  generatedAt: string;
  kid: string;
  contractRows: (string | null)[][];
  contractDocs: ZipEntry[];
  registerRows: (string | null)[][];
  payslipPdfs: ZipEntry[];
  sif: { month: string; fileName: string; text: string;
    findings: unknown[] }[];
  auditEvents: Record<string, unknown>[];
  certificate: Record<string, unknown>;
  attendanceRows: (string | null)[][];
  correctionRows: (string | null)[][];
}

const enc = (s: string) => new TextEncoder().encode(s);
const json = (v: unknown) => enc(`${JSON.stringify(v, null, 2)}\n`);
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");

function readme(d: PackData): string {
  return [`Inspection pack: ${d.companyName}`,
    `Records from ${d.from} to ${d.to}; parts: ${d.parts.join(", ")}.`,
    `Generated ${d.generatedAt}.`, "", PACK_STATEMENT, SIF_STATEMENT,
    VERIFY_STATEMENT, "",
    "How to check this pack:",
    "1. manifest.json lists every file with its size and sha256.",
    "2. manifest.sig is a base64 Ed25519 signature over the text",
    "   \"inspection-pack:v1\\n\" followed by the sha256 (hex) of",
    "   manifest.json, checked with verification-key.pem.",
    "3. audit/events.jsonl re-hashes from prevHashBeforeSlice in",
    "   audit/chain-certificate.json to its lastHash.", ""].join("\n");
}

const PART_FILES: Record<PackPart, (d: PackData) => ZipEntry[]> = {
  contracts: (d) => [{ path: "contracts/contract-figures.csv",
    bytes: enc(toCsv(null, ["employee_number", "basic", "total",
      "effective_from", "source"], d.contractRows)) }, ...d.contractDocs],
  payslips: (d) => [{ path: "payslips/register.csv",
    bytes: enc(toCsv(null, ["period", "employee_number", "employee_name",
      "gross", "net", "status"], d.registerRows)) }, ...d.payslipPdfs],
  wps: (d) => d.sif.flatMap((s) => [
    { path: `wps/${s.month}/${s.fileName}`, bytes: enc(s.text) },
    { path: `wps/${s.month}/findings.json`, bytes: json(s.findings) }]),
  audit: (d) => [{ path: "audit/events.jsonl", bytes: enc(d.auditEvents
    .map((e) => JSON.stringify(e)).join("\n") + (d.auditEvents.length > 0
      ? "\n" : "")) },
  { path: "audit/chain-certificate.json", bytes: json(d.certificate) }],
  attendance: (d) => [{ path: "attendance/attendance.csv",
    bytes: enc(toCsv(null, ["employee_number", "date", "clock_in",
      "clock_out", "minutes", "source"], d.attendanceRows)) }],
  corrections: (d) => [{ path: "corrections/corrections.csv",
    bytes: enc(toCsv(null, ["correction_id", "period", "category",
      "status", "employee_number", "item", "difference"],
    d.correctionRows)) }],
};

/** README plus the files of each part, in a fixed order. */
export function buildPackFiles(d: PackData): ZipEntry[] {
  const order: PackPart[] = ["contracts", "payslips", "wps", "audit",
    "attendance", "corrections"];
  return [{ path: "README.txt", bytes: enc(readme(d)) },
    ...order.filter((p) => d.parts.includes(p))
      .flatMap((p) => PART_FILES[p](d))];
}

/** manifest.json over the content files (not the manifest or key). */
export function manifestOf(d: PackData, files: ZipEntry[]): Uint8Array {
  return json({ format: "inspection-pack/v1", companyName: d.companyName,
    from: d.from, to: d.to, parts: d.parts, employeeCount: d.employeeCount,
    generatedAt: d.generatedAt, kid: d.kid,
    statements: [PACK_STATEMENT, SIF_STATEMENT],
    files: files.map((f) => ({ path: f.path, size: f.bytes.length,
      sha256: sha(f.bytes) })) });
}

/** What the company key signs: the manifest's hash, labelled. */
export function manifestMessage(manifest: Uint8Array): Uint8Array {
  return enc(`inspection-pack:v1\n${sha(manifest)}`);
}
