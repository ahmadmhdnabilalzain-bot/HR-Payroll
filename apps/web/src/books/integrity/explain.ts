import type { IntegrityCheck, IntegrityReport } from "@payroll/engine";
import { count, text, type Explanation }
  from "../../components/explain/types";
import { checkWord, whatWord, type Say } from "./words";

/** What one check compared, as the explain drawer's working. */
export function checkExplain(c: IntegrityCheck, r: IntegrityReport,
  period: string, say: Say): Explanation {
  const name = say(checkWord(c.code));
  return { id: `books-integrity:${c.code}`, title: name,
    subject: say("explain.subject", { period }),
    summary: say("explain.summary", { check: name, n: c.findings,
      total: r.checked }),
    result: { label: say("col.findings"),
      value: count(c.findings, String(c.findings)) },
    inputs: [{ label: say("explain.input"),
      value: count(r.checked, String(r.checked)),
      from: say("explain.from") }],
    rules: [{ text: say("explain.step", { what: say(whatWord(c.code)) }),
      status: "convention", statusLabel: null,
      citation: say("explain.rule.src") }],
    steps: [{ text: say("explain.step", { what: say(whatWord(c.code)) }),
      value: text(say(c.pass ? "pass" : c.code === "EMPTY_JOURNAL"
        ? "warn" : "fail")) }],
    notComputed: c.code === "PERIOD_LOCK_BREACH"
      ? [say("explain.notcomputed")] : [],
    scope: say("explain.scope") };
}

/** The headline: how many of the checks passed. */
export function figureExplain(r: IntegrityReport, period: string,
  say: Say): Explanation {
  const n = r.checks.filter((c) => c.pass).length;
  return { id: "books-integrity:all", title: say("figure"),
    subject: say("explain.subject", { period }),
    summary: say("explain.figure", { n, total: r.checks.length,
      journals: r.checked }),
    result: { label: say("figure"), value: count(n, String(n)) },
    inputs: [{ label: say("explain.input"),
      value: count(r.checked, String(r.checked)),
      from: say("explain.from") }],
    rules: [{ text: say("lede"), status: "convention",
      statusLabel: null, citation: say("explain.rule.src") }],
    steps: r.checks.map((c) => ({ text: say(checkWord(c.code)),
      value: text(say(c.pass ? "pass" : "fail")) })),
    notComputed: [say("explain.notcomputed")],
    scope: say("explain.scope") };
}
