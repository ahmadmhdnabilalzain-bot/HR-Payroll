import { divHalfUp, formatFils } from "./money";

export interface TraceRule {
  key: string;
  value: string;
  status: string;
  pack: string;
  source: string;
  url: string;
}

export interface TraceLine {
  id: string;
  label: string;
  formula: string;
  inputs: Record<string, string>;
  result: string;
  explain: { en: string; ar: string };
  rules: TraceRule[];
}

export type WorkingKind = "proration" | "overtime" | "sum" | "difference";

export interface Working {
  kind: WorkingKind;
  /** The arithmetic with the line's real inputs, e.g. "a × b ÷ c". */
  expression: string;
  /** What that arithmetic gives, in fils. Must equal the engine's result. */
  computed: bigint;
}

const need = (line: TraceLine, key: string): bigint => {
  const v = line.inputs[key];
  if (v === undefined) throw new Error(`${line.id}: missing input ${key}`);
  return BigInt(v);
};

/** Basis points as a multiplier: 2500 gives "1.25". */
export function upliftFactor(bps: bigint): string {
  const total = 10000n + bps;
  const frac = (total % 10000n).toString().padStart(4, "0").replace(/0+$/, "");
  return frac === "" ? `${total / 10000n}` : `${total / 10000n}.${frac}`;
}

/**
 * Rebuild a payslip line's arithmetic from the engine's trace inputs.
 * `amounts` are the fils of the lines a sum or difference refers to.
 */
export function workingFor(line: TraceLine, amounts: bigint[] = []): Working {
  if (line.id === "earn.basic" || line.id.startsWith("earn.allowance#")) {
    const monthly = need(line, "monthly");
    const paid = need(line, "paidHalfDays");
    const total = need(line, "totalHalfDays");
    return {
      kind: "proration",
      expression: `${formatFils(monthly)} × ${paid} ÷ ${total}`,
      computed: divHalfUp(monthly * paid, total),
    };
  }
  if (line.id.startsWith("earn.overtime.")) {
    const basic = need(line, "basicMonthly");
    const minutes = need(line, "minutes");
    const bps = need(line, "upliftBps");
    const divisor = need(line, "dailyDivisor");
    const hours = need(line, "hoursPerDay");
    return {
      kind: "overtime",
      expression:
        `${formatFils(basic)} × ${minutes} × ${upliftFactor(bps)} ÷ ` +
        `(${divisor} × ${hours} × 60)`,
      computed: divHalfUp(
        basic * minutes * (10000n + bps),
        divisor * hours * 60n * 10000n,
      ),
    };
  }
  if (line.id === "pay.net") {
    const [gross = 0n, deductions = 0n] = amounts;
    return {
      kind: "difference",
      expression: `${formatFils(gross)} − ${formatFils(deductions)}`,
      computed: gross - deductions,
    };
  }
  if (line.id === "earn.gross" || line.id === "ded.total") {
    return {
      kind: "sum",
      expression:
        amounts.length === 0 ? "0.00" : amounts.map(formatFils).join(" + "),
      computed: amounts.reduce((a, b) => a + b, 0n),
    };
  }
  throw new Error(`no working defined for ${line.id}`);
}
