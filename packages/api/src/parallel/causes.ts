import type {
  CompareLineKey,
  DiffCause,
  RuleRef,
} from "@payroll/contract";
import {
  DEFAULT_PAYROLL_PACKS,
  explainTrace,
  type PayrollPacks,
  type TraceLine,
} from "@payroll/engine";

/** What `causeFor` knows besides the line and its difference. */
export interface CauseCtx {
  toleranceFils: number;
  partialMonth: boolean;
  /** Trace lines behind each of our compared lines. */
  traceFor: (line: CompareLineKey) => TraceLine[];
  /** Differences (fils) of the earning lines and of all lines. */
  earningDiffSum: bigint;
  allDiffSum: bigint;
  ours: bigint;
  theirs: bigint;
  packs?: PayrollPacks | undefined;
}

export interface Cause {
  cause: DiffCause;
  certainty: "identified" | "possible";
  explanation: string;
  traceIds: string[];
  rules: RuleRef[];
}

const EARNING_LINES: readonly CompareLineKey[] = ["basic", "housing",
  "conveyance", "medical", "passage", "otherAllowances", "overtime"];
export const isEarningLine = (l: CompareLineKey) =>
  EARNING_LINES.includes(l);

function sourceOf(packs: PayrollPacks, packId: string, version: string,
  key: string) {
  const pack = [...packs.payroll, ...packs.gpssa].find((p) =>
    p.id === packId && p.version === version);
  return pack?.params[key]?.source ?? null;
}

/** Every rule named by the trace lines, with its source, unique. */
export function rulesOf(lines: TraceLine[],
  packs: PayrollPacks = DEFAULT_PAYROLL_PACKS): RuleRef[] {
  const out = new Map<string, RuleRef>();
  for (const r of lines.flatMap((l) => l.rules)) {
    const k = `${r.packId}|${r.packVersion}|${r.key}`;
    if (out.has(k)) continue;
    const src = sourceOf(packs, r.packId, r.packVersion, r.key);
    out.set(k, { packId: r.packId, packVersion: r.packVersion, key: r.key,
      status: r.status, sourceUrl: src?.url ?? null,
      sourceNote: src?.note ?? null });
  }
  return [...out.values()];
}

const abs = (x: bigint) => (x < 0n ? -x : x);

function identified(cause: DiffCause, explanation: string,
  lines: TraceLine[] = [], c?: CauseCtx): Cause {
  return { cause, certainty: "identified", explanation,
    traceIds: lines.map((l) => l.id), rules: rulesOf(lines, c?.packs) };
}

function proration(line: CompareLineKey, c: CauseCtx): Cause {
  const lines = c.traceFor(line);
  const rules = rulesOf(lines, c.packs);
  const basis = rules.find((r) => r.key === "prorationBasis");
  return { cause: "proration-convention", certainty: "possible",
    explanation: "We prorate by calendar days in the month (rule " +
      `${basis?.key ?? "prorationBasis"}, status ` +
      `${basis?.status ?? "convention"}). Your payroll may use another ` +
      "day count, such as 30 days.",
    traceIds: lines.map((l) => l.id), rules };
}

/**
 * Pure: the cause of one line's difference, first rule that fits wins
 * (Ruling 13: only the proration convention is "possible").
 */
export function causeFor(line: CompareLineKey, diff: bigint,
  c: CauseCtx): Cause {
  if (diff === 0n) return identified("match", "The amounts match.");
  if (abs(diff) <= BigInt(c.toleranceFils)) {
    return identified("rounding", "The difference is within the " +
      "rounding tolerance you chose.", c.traceFor(line), c);
  }
  if (line === "overtime" && c.ours === 0n && c.theirs > 0n) {
    return identified("input-not-recorded", "No approved overtime is " +
      "recorded in this system for this month; your payroll paid " +
      "overtime.");
  }
  if (line === "totalDeductions" && c.theirs > c.ours) {
    return identified("input-not-recorded", "Deductions other than " +
      "GPSSA (loans, advances, penalties) are not recorded in this " +
      "system for this month.");
  }
  const sum = line === "gross" ? c.earningDiffSum : c.allDiffSum;
  if ((line === "gross" || line === "net") && sum === diff) {
    return identified("follows-from-lines", "The difference equals the " +
      "sum of the differences in the lines above.", c.traceFor(line), c);
  }
  if (isEarningLine(line) && line !== "overtime" && c.partialMonth) {
    return proration(line, c);
  }
  const lines = c.traceFor(line);
  return identified("unexplained", `Our calculation:\n` +
    explainTrace(lines, "en"), lines, c);
}
