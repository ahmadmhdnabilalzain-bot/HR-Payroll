import { fils } from "@payroll/engine";
import {
  count,
  money,
  type Explanation,
} from "../components/explain/types";
import type { RunLog } from "./state";
import type { Say } from "./words";

const n = (x: number) => count(x, String(x));

/**
 * The working behind one run's counts, from the same log line the page
 * and the run log show: the four counts add up to the rows fetched, so
 * the figure and its working cannot differ.
 */
export function countsExplain(say: Say, name: string, run: RunLog,
  which: "created" | "updated" | "skipped" | "failed"): Explanation {
  const labels = { created: say("t.created"), updated: say("t.updated"),
    skipped: say("t.skipped"), failed: say("t.failed") };
  const parts = [run.created, run.updated, run.skipped, run.failed];
  return {
    id: `demo-connector:${run.connector}:${String(run.seq)}:${which}`,
    title: say("x.title", { what: labels[which] }),
    subject: say("x.subject", { name }),
    summary: say("x.sum"),
    result: { label: labels[which], value: n(run[which]) },
    inputs: [{ label: say("x.rows"), value: n(run.rows),
      from: say("x.from.batch") }],
    rules: [{ text: say("x.rule"), status: "convention",
      statusLabel: null, citation: say("x.rulePlace") }],
    steps: [
      ...(["created", "updated", "skipped", "failed"] as const).map(
        (k, i) => ({ text: labels[k], value: n(parts[i] ?? 0),
          op: "add" as const })),
      { text: say("x.rows"), value: n(parts.reduce((a, b) => a + b, 0)),
        op: "total" as const }],
    notComputed: [say("x.notComputed")],
    scope: say("x.scope"),
  };
}

/** One opportunity brought in, for the value working. */
export interface ValueLine {
  ref: string;
  name: string;
  value: number;
}

/** The working behind the value of the opportunities brought in. */
export function valueExplain(say: Say, name: string,
  lines: readonly ValueLine[]): Explanation {
  const total = lines.reduce((a, l) => a + l.value, 0);
  return {
    id: "demo-connector:sales:value",
    title: say("x.title", { what: say("c.keptTotal") }),
    subject: say("x.subject", { name }),
    summary: say("x.valueSummary"),
    result: { label: say("x.valueTotal"), value: money(fils(BigInt(total))) },
    inputs: [{ label: say("x.valueInputs"), value: n(lines.length),
      from: say("x.from.pipe") }],
    rules: [{ text: say("x.valueRule"), status: "convention",
      statusLabel: null, citation: say("x.rulePlace") }],
    steps: [
      ...lines.map((l) => ({ text: `${l.ref} ${l.name}`,
        value: money(fils(BigInt(l.value))), op: "add" as const })),
      { text: say("x.valueTotal"), value: money(fils(BigInt(total))),
        op: "total" as const }],
    notComputed: [say("x.notComputed")],
    scope: say("x.scope"),
  };
}
