import { EngineError } from "../errors";
import { isValidIsoDate } from "../dates";
import type { RuleSource } from "../rules/types";

/**
 * Sick days the caller flags as caused by misconduct, alcohol, drugs or
 * breach of safety instructions are not paid sick leave (Decree-Law
 * 33/2021 Art 31(4); Executive Regulation Art 20). The engine NEVER
 * decides misconduct: the caller supplies the flag, and a person (not
 * this function) is answerable for it. The text is read in
 * docs/research/2026-11-26-labour-law-primary.md section 7. Nothing
 * here says an authority accepts the result.
 */
const LAW_URL = "https://uaelegislation.gov.ae/en/legislations/1541";
const ER_URL = "https://uaelegislation.gov.ae/en/legislations/1547";

/** Inline sources, for the controller to register in sources.ts. */
export const SICK_MISCONDUCT_SOURCES: Readonly<Record<string,
  RuleSource>> = Object.freeze({
  DL33_ART31_4: Object.freeze({ url: LAW_URL, note: "Federal Decree-Law " +
    "33 of 2021, Article 31(4): sick leave is not paid when the illness " +
    "results from misconduct (cases set in the Executive Regulation)" }),
  ER1_2022_ART20: Object.freeze({ url: ER_URL, note: "Cabinet " +
    "Resolution 1 of 2022 (Executive Regulation), Article 20: no sick " +
    "leave for illness caused by alcohol or drugs (report of the " +
    "competent authority required) or by violating safety instructions" }),
});

export type SickMisconductReason = "misconduct" | "alcohol-or-drugs" |
  "safety-instructions";

export interface SickMisconductInput {
  /** Sick absence dates (YYYY-MM-DD) the caller flags. */
  days: readonly string[];
  /** The caller's own finding; the engine does not test it. */
  reason: SickMisconductReason;
  /** Alcohol or drugs: is the authority's report on file? */
  authorityReportOnFile?: boolean;
}

export interface SickMisconductResult {
  /** The flagged days, sorted, without repeats. */
  unpaidDates: string[];
  unpaidDays: number;
  /** Always false: these days are not paid sick leave. */
  paid: false;
  reason: SickMisconductReason;
  sources: RuleSource[];
  sourceIds: string[];
  /** Plain words for the payslip or the explain drawer. */
  explanation: string;
  /** Things the caller must still settle, in plain words. */
  notes: string[];
  /** The finding came from the caller, not from the engine. */
  decidedBy: "caller";
}

/** Marks flagged sick days unpaid; the finding itself is the caller's. */
export function sickMisconductCheck(input: SickMisconductInput):
  SickMisconductResult {
  for (const d of input.days) {
    if (!isValidIsoDate(d)) {
      throw new EngineError("INVALID_INPUT",
        "sick day must be a date YYYY-MM-DD",
        { field: "days", value: d });
    }
  }
  const unpaidDates = [...new Set(input.days)].sort();
  const drugs = input.reason === "alcohol-or-drugs";
  const ids = drugs || input.reason === "safety-instructions"
    ? ["DL33_ART31_4", "ER1_2022_ART20"] : ["DL33_ART31_4"];
  const notes: string[] = [];
  if (drugs && input.authorityReportOnFile !== true) {
    notes.push("Executive Regulation Art 20 asks for a report of the " +
      "competent authority for alcohol or drugs: none is on file");
  }
  if (input.reason === "safety-instructions") {
    notes.push("Executive Regulation Art 20 asks that the worker was " +
      "aware of the safety instruction: the worker's confirmed " +
      "awareness of it must be on file");
  }
  if (unpaidDates.length > 0) {
    notes.push("the finding of misconduct is the caller's; the engine " +
      "does not decide it");
  }
  return { unpaidDates, unpaidDays: unpaidDates.length, paid: false,
    reason: input.reason,
    sources: ids.map((id) => ({ ...SICK_MISCONDUCT_SOURCES[id]! })),
    sourceIds: ids,
    explanation: unpaidDates.length === 0 ? "no days flagged"
      : `${unpaidDates.length} sick day(s) flagged as ${input.reason} ` +
        "are unpaid (Decree-Law 33/2021 Art 31(4); Executive " +
        "Regulation Art 20)",
    notes, decidedBy: "caller" };
}
