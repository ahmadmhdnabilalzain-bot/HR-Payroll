import raw from "../data/sample.json";
import type { TraceLine } from "./working";

export interface SifFinding {
  severity: string;
  code: string;
  message: string;
  line: number;
  field: number;
  value: string;
}

export interface SifFile {
  fileName: string;
  lines: string[];
  total: string;
  findings: SifFinding[];
  report: string[];
}

export const sample = raw as {
  sourceCase: string;
  payslip: {
    year: number;
    month: number;
    payStart: string;
    payEnd: string;
    daysInPeriod: number;
    earnings: { traceId: string; kind: string; amount: string }[];
    gross: string;
    totalDeductions: string;
    net: string;
    notComputed: string[];
    notApplicable: string[];
  };
  trace: TraceLine[];
  sif: { clean: SifFile; typo: SifFile };
  settlement: { sourceSample: string; en: string[]; ar: string[] };
};

/**
 * An engine sentence for visitors: the trailing list of rule statuses,
 * such as " (official, convention).", is dropped and the rest kept.
 */
export function plainLine(line: string): { label: string; value: string } {
  const text = line.replace(/\s*\([^()]*\)\.?$/u, "").replace(/\.$/u, "");
  const at = text.indexOf(": ");
  return at === -1
    ? { label: text, value: "" }
    : { label: text.slice(0, at), value: text.slice(at + 2) };
}

export function settlementRows(lang: "en" | "ar") {
  const lines = sample.settlement[lang];
  return [2, 3, 6, 7].map((i) => {
    const line = lines[i];
    if (line === undefined) throw new Error("settlement output changed shape");
    return plainLine(line);
  });
}

export function traceLine(id: string): TraceLine {
  const line = sample.trace.find((t) => t.id === id);
  if (line === undefined) throw new Error(`sample has no trace line ${id}`);
  return line;
}
