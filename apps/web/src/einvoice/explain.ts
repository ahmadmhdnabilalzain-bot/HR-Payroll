import { fils } from "@payroll/engine";
import { count, text, type Explanation, type SourceStatus }
  from "../components/explain/types";
import type { CheckRow } from "./checks";
import type { DateRow } from "./readiness";
import type { Say } from "./words";
import type { WordKey } from "./words";

/** A date row's value in words: a date, days, an amount, or nothing. */
export function valueText(r: DateRow, day: (iso: string) => string,
  say: Say): string {
  if (r.value === null) return say("r.notComputed");
  if (r.key === "issueWindowBusinessDays") {
    return say("r.days", { n: String(r.value) });
  }
  return typeof r.value === "string" ? day(r.value) : String(r.value);
}

const STATUS: Record<DateRow["status"], SourceStatus> = {
  official: "official", secondary: "secondary",
  convention: "convention", unsourced: "unsourced" };

/**
 * The explanation of one date or rule: what the pack holds, its status
 * and its source, and nothing else. Nothing is computed, and a rule the
 * pack leaves unsourced says so and holds no figure.
 */
export function dateExplanation(r: DateRow, value: string, say: Say)
  : Explanation {
  const what = say(`d.${r.key}` as WordKey);
  const none = r.value === null;
  const money = r.key === "largeRevenueThresholdFils" &&
    typeof r.value === "number";
  const shown = money ? { kind: "money" as const,
    fils: fils(BigInt(r.value as number)) } : text(value);
  return {
    id: `einv:rule:${r.key}`, title: what, subject: say("ex.subject"),
    summary: say("ex.summary", { what, value }),
    result: { label: say("ex.inPack"), value: shown },
    inputs: [{ label: say("ex.pack"), value: text(r.packVersion),
      from: say("ex.from") }],
    rules: [{ text: what, status: STATUS[r.status],
      statusLabel: r.status === "secondary" ? say("st.secondary") : null,
      citation: r.note === null ? null
        : r.url === null || r.url === "" ? r.note : `${r.note} (${r.url})` }],
    steps: [{ text: say("ex.step", { value }), value: shown }],
    notComputed: [say("ex.notDue"), ...(none ? [say("ex.noSource")] : []),
      ...(r.status === "secondary" ? [say("ex.secondaryNote")] : [])],
    scope: say("ex.scope"),
  };
}

const NOTE: Record<string, WordKey | undefined> = { vat: "ex.rateNote",
  trn: "ex.trnNote", fields: "ex.fieldsNote" };

/** The explanation of one check's counts. */
export function checkExplanation(r: CheckRow, say: Say): Explanation {
  const name = say(`c.${r.check}` as WordKey);
  const note = NOTE[r.check];
  return {
    id: `einv:check:${r.check}`, title: name,
    subject: say("ex.subject"),
    summary: say("ex.checkSummary", { passed: r.passed, total: r.total }),
    result: { label: say("ex.checkPass"),
      value: count(r.passed, String(r.passed)) },
    inputs: [{ label: say("ex.checkSteps"),
      value: count(r.total, String(r.total)), from: say("ex.checkFrom") }],
    rules: [{ text: say(`c.${r.check}.d` as WordKey),
      status: "convention", statusLabel: null,
      citation: say("ex.checkFrom") }],
    steps: [
      { text: say("ex.checkSteps"), value: count(r.total, String(r.total)),
        op: "add" },
      { text: say("ex.checkFail"),
        value: count(r.failing, String(r.failing)), op: "less" },
      { text: say("ex.checkPass"), value: count(r.passed, String(r.passed)),
        op: "total" }],
    notComputed: note === undefined ? [] : [say(note)],
    scope: say("ex.scope"),
  };
}
