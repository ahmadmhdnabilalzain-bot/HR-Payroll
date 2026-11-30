import { addDays } from "../okr/dates";
import { DEWS_PACKS, fils, type Fils, type PayslipInput,
  type TraceLine, type TraceRule } from "@payroll/engine";
import {
  dewsOutcome,
  difcExit,
  type DewsOutcome,
  type DifcExit,
  type PensionSettings,
} from "@payroll/demo-data/pension-lines";
import { money, text, type Explanation, type ExplainRule,
  type SourceStatus } from "../components/explain/types";
import type { SettleLine } from "../exitdocs/state";
import type { Say } from "./words";

/**
 * The settlement of a leaver at a DIFC employer, as we read the DIFC
 * Employment Law (Art 65, 66, 19): gratuity only for service before 1
 * February 2020, later service in the DEWS plan, the outstanding DEWS
 * contribution paid by the employer into the plan. Pure: no React, no
 * clock, no store. With the setting off the view is "off" and every
 * adjustment is the identity, so the default settlement never moves.
 */

export type DifcView =
  | { kind: "off" }
  /** A UAE or GCC national: the pension is GPSSA, DEWS not computed. */
  | { kind: "national"; reason: string }
  | { kind: "difc"; mainland: Fils; exit: DifcExit; dews: DewsOutcome;
    /** The DEWS month: the month of the last working day. */
    month: { year: number; month: number };
    /** Last working day: the final payment falls due 14 days later. */
    lastDay: string };

const NATIONAL = new Set(["uae-national", "gcc-national"]);

export function difcView(input: PayslipInput, lastDay: string,
  mainland: Fils, settings: PensionSettings): DifcView {
  if (!settings.difcEmployer) return { kind: "off" };
  const wc = input.employee.workerClass;
  const month = { year: Number(lastDay.slice(0, 4)),
    month: Number(lastDay.slice(5, 7)) };
  const at: PayslipInput = { ...input, ...month,
    employee: { ...input.employee, leavingDate: lastDay } };
  if (NATIONAL.has(wc)) {
    const d = dewsOutcome(at, settings);
    return { kind: "national", reason: d.status === "not-computed"
      ? d.reason : "" };
  }
  const exit = difcExit(at, lastDay, settings);
  if (exit === null) return { kind: "off" };
  return { kind: "difc", mainland, exit, dews: dewsOutcome(at, settings),
    month, lastDay };
}

/** Art 19(1)(d), as we read it: 14 days after the termination date. */
export function finalDue(lastDay: string): string {
  return addDays(lastDay, 14);
}

/** The gratuity the settlement shows: DIFC's, or the mainland one. */
export const gratuityOf = (v: DifcView, mainland: Fils): Fils =>
  v.kind === "difc" ? v.exit.gratuity.amount : mainland;

/** The total with the DIFC gratuity in place of the mainland one. The
 * DEWS contribution goes into the plan, not to the leaver. */
export const totalOf = (v: DifcView, total: Fils): Fils =>
  v.kind === "difc"
    ? fils(total - v.mainland + v.exit.gratuity.amount) : total;

/** DEWS owed for the final month, or null when nothing is worked out. */
export function dewsAmount(v: DifcView): Fils | null {
  if (v.kind !== "difc" || v.dews.status !== "computed") return null;
  return v.dews.result.amount;
}

/* ------------------------- the exit document ------------------------ */

const line = (id: string, kind: SettleLine["kind"], amount: Fils | null,
  status: SettleLine["status"], inTotal: boolean, basis: string):
  SettleLine => ({ id, kind, amount, status, direction: amount === null
  ? "none" : "to-employee", inTotal, text: "", basis });

/** The lines that replace the mainland gratuity line ([] when off). */
export function docLines(v: DifcView): SettleLine[] {
  if (v.kind === "national") {
    return [line("difc-national", "note", null, "not-computed", false,
      "DIFC EL Art 65(3)")];
  }
  if (v.kind !== "difc") return [];
  const out = [
    line("difc-gratuity", "gratuity", v.exit.gratuity.amount, "computed",
      true, "DIFC EL Art 66(1)-(3)"),
    line("difc-mainland", "note", null, "note", false, "DL Art 51")];
  const d = dewsAmount(v);
  out.push(d === null ? line("difc-dews", "note", null, "not-computed",
    false, "DIFC EL Art 19(1)(b), (d)")
    : line("difc-dews", "note", d, "computed", false,
      "DIFC EL Art 19(1)(b), (d)"));
  return out;
}

/* --------------------------- the explanations ----------------------- */

const KNOWN: readonly SourceStatus[] = ["official", "secondary",
  "convention"];

function paramNote(key: string): string | null {
  for (const p of DEWS_PACKS) {
    if (Object.hasOwn(p.params, key)) return p.params[key]?.source?.note
      ?? null;
  }
  return null;
}

const shownValue = (r: TraceRule): string =>
  /Bps$/.test(r.key) ? String(Number(r.value) / 100) : r.value;

function ruleOf(r: TraceRule, say: Say): ExplainRule | null {
  const key = `r.${r.key}`;
  if (!(key in SENTENCES)) return null;
  const note = paramNote(r.key);
  const known = KNOWN.find((x) => x === r.status);
  const status: SourceStatus = note === null || known === undefined
    ? "unsourced" : known;
  return { text: say(SENTENCES[key]!, { v: shownValue(r) }), status,
    statusLabel: say("asRead"),
    citation: status === "unsourced" ? null : note };
}

const SENTENCES: Record<string, Parameters<Say>[0]> = {
  "r.gratuityFirstDays": "r.gratuityFirstDays",
  "r.gratuityLaterDays": "r.gratuityLaterDays",
  "r.gratuityFirstYears": "r.gratuityFirstYears",
  "r.gratuityCapAnnualWages": "r.gratuityCapAnnualWages",
  "r.gratuityMinYears": "r.gratuityMinYears",
  "r.dewsCommencement": "r.dewsCommencement",
  "r.dewsDailyDivisor": "r.dewsDailyDivisor",
  "r.dewsFirstTierBps": "r.dewsFirstTierBps",
  "r.dewsLaterTierBps": "r.dewsLaterTierBps",
  "r.dewsFirstTierYears": "r.dewsFirstTierYears",
  "r.dewsBasicFloorBps": "r.dewsBasicFloorBps",
  "r.dewsDueDay": "r.dewsDueDay",
};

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

type Who = { id: string; name: string };

/** "DIFC gratuity (service before 1 February 2020)", with its working. */
export function gratuityExplanation(v: DifcView, who: Who, say: Say,
  date: (iso: string) => string = (s) => s): Explanation | undefined {
  if (v.kind !== "difc") return undefined;
  const g = v.exit.gratuity;
  const t = v.exit.trace.find((l) => l.id === "difc.gratuity");
  const annual = t?.inputs["annualBasic"];
  const cap = t?.inputs["cap"];
  return { id: `difc-gratuity:${who.id}`, title: say("gratuity"),
    subject: who.name,
    summary: say("summaryGratuity", { days: String(g.priorServiceDays) }),
    result: { label: say("gratuity"), value: money(g.amount) },
    inputs: [],
    rules: rulesOf(v.exit.trace, ["difc.gratuity"], say),
    steps: [{ text: say("stepDays"),
      value: text(String(g.priorServiceDays)) },
    ...(annual === undefined ? [] : [{ text: say("stepBasic"),
      value: money(fils(BigInt(annual))) }]),
    ...(cap === undefined ? [] : [{ text: say("stepCap"),
      value: money(fils(BigInt(cap))) }]),
    { text: say("gratuity"), value: money(g.amount) },
    { text: say("finalDue"), value: text(date(finalDue(v.lastDay))) }],
    notComputed: g.amount === 0n ? [say("gratuityNone")] : [],
    scope: say("scope") };
}

/** The outstanding DEWS employer contribution, with its working. */
export function dewsExplanation(v: DifcView, who: Who, say: Say,
  date: (iso: string) => string): Explanation | undefined {
  if (v.kind !== "difc" || v.dews.status !== "computed") return undefined;
  const r = v.dews.result;
  const due = date(r.dueBy);
  return { id: `difc-dews:${who.id}`, title: say("dews"),
    subject: who.name,
    summary: say("summaryDews", { date: due }),
    result: { label: say("dews"), value: money(r.amount) },
    inputs: [],
    rules: rulesOf(v.dews.trace, ["employer.dews", "dews.base"], say),
    steps: [{ text: say("stepBase"), value: money(r.base) },
      { text: say("stepDue"), value: text(due) }],
    notComputed: [say("rulesNote")], scope: say("scope") };
}

/** The statement PDF rows: amounts are `{ fils }`, so masks apply. */
export function pdfKvs(v: DifcView, say: Say):
  [string, string | { fils: Fils }][] {
  if (v.kind !== "difc") return [];
  const d = dewsAmount(v);
  return [[say("gratuity"), { fils: v.exit.gratuity.amount }],
    [say("mainland"), say("notDue")],
    [say("dews"), d === null ? say("notComputed") : { fils: d }]];
}
