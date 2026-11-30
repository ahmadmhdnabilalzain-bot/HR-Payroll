import { fils } from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import type { Found } from "./model";
import type { GroupRow } from "./report";
import type { Say } from "./words";

/**
 * The working behind a figure, for the explain drawer. A breach shows
 * what was counted, the limit and the policy version; a report total
 * lists the claims added up. Nothing is computed here: the numbers come
 * from the engine's working.
 */
export function breachExplanation(f: Found, version: number, say: Say,
  codeWord: string): Explanation {
  const { breach: b, claim: c } = f;
  const w = b.working;
  const what = c.label.split(",")[0]?.trim() ?? c.label;
  const summary = say(b.code === "OVER_ITEM_LIMIT" ? "ex.itemSummary"
    : b.code === "OVER_MONTH_LIMIT" ? "ex.monthSummary"
      : b.code === "RECEIPT_MISSING" ? "ex.receiptSummary"
        : "ex.dupSummary", { what });
  const steps: ExplainStep[] = [];
  if (b.code === "OVER_MONTH_LIMIT") {
    steps.push({ text: say("ex.before"), value: money(w.before),
      op: "add" });
  }
  steps.push({ text: say("ex.this"), value: money(w.amount), op: "add" });
  steps.push({ text: say("ex.total"), value: money(w.total),
    op: "total" });
  if (w.limit !== null) {
    steps.push({ text: say("ex.limit"), limit: { used: w.total,
      cap: w.limit } });
  }
  if (w.twin !== null) {
    steps.push({ text: say("ex.twin", { twin: w.twin }) });
  }
  const ruleText = b.code === "OVER_ITEM_LIMIT" ? say("ex.ruleItem")
    : b.code === "OVER_MONTH_LIMIT" ? say("ex.ruleMonth")
      : b.code === "RECEIPT_MISSING" ? say("ex.ruleReceipt")
        : say("ex.ruleDup");
  return { id: `exppolicy:${b.code}:${b.claimId}:${b.lineId}`,
    title: codeWord, subject: c.name, summary,
    result: { label: say("ex.total"), value: money(w.total) },
    inputs: [
      { label: say("ex.person"), value: text(c.name),
        from: say("ex.record") },
      { label: say("ex.grade"), value: text(c.grade === null
        ? say("ex.unknownGrade") : String(c.grade)),
      from: say("ex.record") },
      { label: say("ex.rulesOf"), value: text(w.ruleGrade === null
        ? say("ex.gradeAll") : say("set.gradeN", { n: w.ruleGrade })),
      from: say("ex.scope", { n: version }) },
      ...(w.month === null ? [] : [{ label: say("ex.month"),
        value: text(w.month), from: say("ex.record") }]),
    ],
    rules: [{ text: ruleText, status: "convention", statusLabel: null,
      citation: say("ex.rule", { n: version }) }],
    steps, notComputed: [say("ex.notPaid")],
    scope: say("ex.scope", { n: version }) };
}

/** The claims behind one total of a report. */
export function totalExplanation(rows: readonly GroupRow[], title: string,
  subject: string, idKey: string, say: Say): Explanation {
  const claims = rows.flatMap((r) => r.claims);
  const total = fils(claims.reduce((n, c) => n + c.amount, 0n));
  return { id: `exppolicy:total:${idKey}`, title, subject,
    summary: say("ex.sumSummary"),
    result: { label: say("ex.sum"), value: money(total) },
    inputs: [{ label: say("ex.claims"), value: count(claims.length,
      String(claims.length)), from: say("ex.from") }],
    rules: [{ text: say("rp.note"), status: "convention",
      statusLabel: null, citation: say("ex.scopeReport") }],
    steps: [...claims.map((c): ExplainStep => ({ text: say("ex.claimLine",
      { who: c.name, what: c.label.split(",")[0]?.trim() ?? c.label,
        date: c.date }), value: money(c.amount), op: "add" })),
    { text: say("ex.total"), value: money(total), op: "total" }],
    notComputed: [say("ex.notPaid")], scope: say("ex.scopeReport") };
}
