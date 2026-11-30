import { count, text, type Explanation } from "../components/explain/types";
import type { RunEntry } from "./model";
import { say, type Vars } from "./words";

/**
 * The working behind a run count: the queued runs and the failed ones
 * add up to the runs in the log (the steps are checked to sum). One
 * explanation serves the Runs column, a schedule's page and the log's
 * headline figure; `name` is the schedule's, or null for all of them.
 */
export function runsExplain(lang: "en" | "ar", id: string,
  name: string | null, runs: readonly RunEntry[], when: string)
  : Explanation {
  const q = runs.filter((r) => r.outcome === "queued").length;
  const f = runs.length - q;
  const v: Vars = { n: runs.length, q, f };
  const nm = name ?? say(lang, "ex.all");
  return { id: `sched-runs:${id}`,
    title: say(lang, "ex.title", { name: nm }), subject: nm,
    summary: say(lang, "ex.summary", v),
    result: { label: say(lang, "ex.total"),
      value: count(runs.length, String(runs.length)) },
    inputs: [{ label: say(lang, "ex.input"), value: text(when),
      from: say(lang, "ex.from") }],
    rules: [{ text: say(lang, "ex.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say(lang, "ex.queued"), value: count(q, String(q)),
        op: "add" },
      { text: say(lang, "ex.failed"), value: count(f, String(f)),
        op: "add" },
      { text: say(lang, "ex.total"),
        value: count(runs.length, String(runs.length)), op: "total" }],
    notComputed: [say(lang, "ex.nc")], scope: say(lang, "ex.scope") };
}
