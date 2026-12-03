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

export function traceLine(id: string): TraceLine {
  const line = sample.trace.find((t) => t.id === id);
  if (line === undefined) throw new Error(`sample has no trace line ${id}`);
  return line;
}
