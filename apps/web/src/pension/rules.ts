import {
  DEWS_PACKS,
  fils,
  formatAed,
  GCC_PACKS,
  GPSSA_PACKS,
  type RuleParam,
  type TraceLine,
  type TraceRule,
} from "@payroll/engine";
import type { ExplainRule, SourceStatus }
  from "../components/explain/types";
import type { Say, WordKey } from "./words";

/**
 * The rules a pension or DEWS figure used, as plain sentences for the
 * explain panel's "Rules used": each with its status and the source the
 * pack holds, labelled "as we read it". A rounding choice is left out.
 */

const pct = (v: string): string => `${Number(v) / 100}%`;
const aed = (v: string): string => formatAed(fils(BigInt(v)));

type Sentence = { key: WordKey; v?: (x: string) => string };

/** By the end of the key, so the Law 7 and Decree-Law 57 keys share. */
const BY_END: readonly [RegExp, Sentence][] = [
  [/EmployeeBps$/, { key: "r.employeeBps", v: pct }],
  [/EmployerBps$/, { key: "r.employerBps", v: pct }],
  [/GovSupportBps$/, { key: "r.govBps", v: pct }],
  [/GovSupportBelowFils$/, { key: "r.govBelow", v: aed }],
  [/MinSalaryFils$/, { key: "r.min", v: aed }],
  [/MaxSalaryFils$/, { key: "r.max", v: aed }],
  [/^gpssaFixingRule$/, { key: "r.fixing" }],
  [/^gpssaContributionSalaryBase$/, { key: "r.base" }],
  [/^dewsFirstTierBps$/, { key: "r.dewsFirst", v: pct }],
  [/^dewsLaterTierBps$/, { key: "r.dewsLater", v: pct }],
  [/^dewsFirstTierYears$/, { key: "r.dewsYears", v: String }],
  [/^dewsBasicFloorBps$/, { key: "r.dewsFloor", v: pct }],
  [/^dewsDailyDivisor$/, { key: "r.dewsDivisor", v: String }],
  [/^dewsDueDay$/, { key: "r.dewsDue", v: String }],
  // The GCC home schemes' rows, keyed like `OM.employerBps`.
  [/\.employerBps$/, { key: "r.gccEmployer", v: pct }],
  [/\.employeeBps$/, { key: "r.gccEmployee", v: pct }],
  [/\.employeeExtraBps$/, { key: "r.gccExtra", v: pct }],
  [/^employerShareCapBps$/, { key: "r.gccCap", v: pct }],
  [/\.from$/, { key: "r.gccFrom" }],
  [/^dueDay$/, { key: "r.gccDue", v: String }],
];

/** How a home scheme's salary base reads, by the pack's own value. */
const BASIS: Record<string, WordKey> = { "total-wage": "gb.total",
  "basic+fixed-allowance": "gb.fixed",
  "basic+housing+commission": "gb.housing",
  "all-allowances-capped-kd": "gb.kw",
  "basic+social+housing-capped-qr": "gb.qa" };

function sentence(r: TraceRule, say: Say): string | null {
  if (/LastMonth$/.test(r.key)) {
    return say(r.value === "full-month" ? "r.lastFull" : "r.lastNone");
  }
  if (/\.basis$/.test(r.key)) {
    const k = BASIS[r.value];
    return k === undefined ? null : say("r.gccBasis", { v: say(k) });
  }
  const hit = BY_END.find(([re]) => re.test(r.key))?.[1];
  if (hit === undefined) return null;
  return say(hit.key, hit.v === undefined ? {} : { v: hit.v(r.value) });
}

function paramOf(key: string): RuleParam | undefined {
  for (const p of [...GPSSA_PACKS, ...DEWS_PACKS, ...GCC_PACKS]) {
    if (Object.hasOwn(p.params, key)) return p.params[key];
  }
  return undefined;
}

const KNOWN: readonly SourceStatus[] = ["official", "secondary",
  "convention"];

function ruleOf(r: TraceRule, say: Say): ExplainRule | null {
  const text = sentence(r, say);
  if (text === null) return null;
  const note = paramOf(r.key)?.source?.note ?? null;
  const known = KNOWN.find((x) => x === r.status);
  const status: SourceStatus = note === null || known === undefined
    ? "unsourced" : known;
  return { text, status, statusLabel: say("ex.asRead"),
    citation: status === "unsourced" ? null : note };
}

/** The rules of these trace lines, each sentence once. */
export function rulesOf(trace: readonly TraceLine[], ids: readonly string[],
  say: Say): ExplainRule[] {
  const seen = new Set<string>();
  const out: ExplainRule[] = [];
  for (const id of ids) {
    for (const r of trace.find((l) => l.id === id)?.rules ?? []) {
      const x = ruleOf(r, say);
      if (x === null || seen.has(x.text)) continue;
      seen.add(x.text);
      out.push(x);
    }
  }
  return out;
}

/** A trace line's input, or "" when it is missing. */
export const inputOf = (trace: readonly TraceLine[], id: string,
  name: string): string =>
  trace.find((l) => l.id === id)?.inputs[name] ?? "";

export { pct };
