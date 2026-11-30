import { count, money, text, type Explanation, type ExplainStep }
  from "../components/explain/types";
import type { Lang } from "../i18n/types";
import { totalsOf, type BalanceRow, type BalanceTotals }
  from "./balances";
import { STATUSES, type Counts, type RowStatus } from "./diff";
import { daysPlain, toFils } from "./norm";
import type { ImportBatch } from "./overlay";
import { say, type WordKey } from "./strings";

/**
 * Explain drawers for every count and total. Plain data for the shared
 * explain panel (which masks money while amounts are hidden). The sums
 * pass the panel's own check: rows read, less the other buckets, is
 * the bucket.
 */
const RULE: Record<RowStatus, WordKey> = { new: "x.ruleNew",
  changed: "x.ruleChanged", unchanged: "x.ruleUnchanged",
  rejected: "x.ruleRejected" };

const rule = (lang: Lang, k: WordKey) => ({ text: say(lang, k),
  status: "convention" as const, statusLabel: null,
  citation: say(lang, "x.cite") });

export function countExplain(lang: Lang, kind: "people" | "balances",
  bucket: RowStatus, counts: Counts, rows: readonly { row: number;
    status: RowStatus; id: string }[], fileName: string): Explanation {
  const word = say(lang, bucket);
  const list = rows.filter((r) => r.status === bucket).slice(0, 40)
    .map((r) => `${r.row} (${r.id})`).join(", ");
  const steps: ExplainStep[] = [{ text: say(lang, "x.rowsRead"),
    value: count(counts.read, say(lang, "rowsWord", { n: counts.read })),
    op: "add" }];
  for (const b of STATUSES.filter((x) => x !== bucket)) {
    steps.push({ text: say(lang, "x.lessOther", { bucket: say(lang, b) }),
      value: count(counts[b], say(lang, "rowsWord", { n: counts[b] })),
      op: "less" });
  }
  steps.push({ text: word, value: count(counts[bucket],
    say(lang, "rowsWord", { n: counts[bucket] })), op: "total" });
  steps.push({ text: say(lang, "x.rowsAre", { bucket: word,
    list: list === "" ? say(lang, "x.noRows") : list }) });
  return { id: `dimport:${kind}:${bucket}`, title: word,
    subject: fileName, summary: say(lang, RULE[bucket]),
    result: { label: word, value: count(counts[bucket],
      say(lang, "rowsWord", { n: counts[bucket] })) },
    inputs: [{ label: say(lang, "x.file"), value: text(fileName),
      from: say(lang, "x.fromFile") },
    { label: say(lang, "x.rowsRead"), value: count(counts.read,
      say(lang, "rowsWord", { n: counts.read })),
    from: say(lang, "x.fromFile") }],
    rules: [rule(lang, RULE[bucket])], steps,
    notComputed: [say(lang, "x.notWritten")], scope: say(lang, "x.scope") };
}

type Total = keyof BalanceTotals;
const TOTAL_WORD: Record<Total, WordKey> = { ytdGross: "totalGross",
  ytdDeductions: "totalDeductions", leaveDays: "totalLeave",
  gratuity: "totalGratuity" };

/** The totals of an opening balances dry run, one drawer per total. */
export function totalExplain(lang: Lang, field: Total,
  rows: readonly BalanceRow[], fileName: string): Explanation {
  const val = (n: number) => field === "leaveDays"
    ? count(n, say(lang, "days", { n: daysPlain(n) }))
    : money(toFils(n));
  const what = say(lang, TOTAL_WORD[field]);
  const a = totalsOf(rows, "new")[field];
  const b = totalsOf(rows, "changed")[field];
  const c = totalsOf(rows, "unchanged")[field];
  const rejected = rows.filter((r) => r.status === "rejected").length;
  return { id: `dimport:total:${field}`,
    title: say(lang, "x.totalOf", { what }), subject: fileName,
    summary: say(lang, "x.totalOf", { what }),
    result: { label: what, value: val(a + b + c) },
    inputs: [{ label: say(lang, "x.file"), value: text(fileName),
      from: say(lang, "x.fromFile") }],
    rules: [rule(lang, "x.ruleRejected")],
    steps: [{ text: say(lang, "x.newRows"), value: val(a), op: "add" },
      { text: say(lang, "x.changedRows"), value: val(b), op: "add" },
      { text: say(lang, "unchanged"), value: val(c), op: "add" },
      { text: what, value: val(a + b + c), op: "total" }],
    notComputed: [say(lang, "x.rejectedLeft", { n: rejected }),
      say(lang, "x.notWritten")], scope: say(lang, "x.scope") };
}

/** A figure on the overview: batches standing and rolled back. */
export function batchExplain(lang: Lang, which: "live" | "rolled",
  batches: readonly ImportBatch[]): Explanation {
  const rolled = batches.filter((b) => b.status === "rolled-back").length;
  const n = which === "live" ? batches.length - rolled : rolled;
  const word = say(lang, which === "live" ? "liveBatches" : "rolledBack");
  const c = (v: number) => count(v, String(v));
  const steps: ExplainStep[] = which === "live"
    ? [{ text: say(lang, "x.committed"), value: c(batches.length),
      op: "add" }, { text: say(lang, "x.rolled"), value: c(rolled),
      op: "less" }, { text: word, value: c(n), op: "total" }]
    : [{ text: say(lang, "rolledBack"), value: c(rolled), op: "add" },
      { text: word, value: c(n), op: "total" }];
  return { id: `dimport:batches:${which}`, title: word,
    subject: say(lang, "title"), summary: word, result: { label: word,
      value: c(n) }, inputs: [{ label: say(lang, "x.committed"),
      value: c(batches.length), from: say(lang, "title") }],
    rules: [rule(lang, "x.ruleRejected")], steps,
    notComputed: [], scope: say(lang, "x.scope") };
}

/** People or balance rows held by the batches that stand. */
export function heldExplain(lang: Lang, which: "people" | "balances",
  perBatch: readonly { no: number; n: number }[], held: number):
  Explanation {
  const word = say(lang, which === "people" ? "x.peopleHeld"
    : "x.balancesHeld");
  const c = (v: number) => count(v, String(v));
  const sum = perBatch.reduce((x, y) => x + y.n, 0);
  const steps: ExplainStep[] = perBatch.map((p) => ({
    text: say(lang, "x.peopleStep", { no: p.no }), value: c(p.n),
    op: "add" as const }));
  if (steps.length === 0) {
    steps.push({ text: say(lang, "x.fromBatches"), value: c(0),
      op: "add" });
  }
  if (sum > held) {
    steps.push({ text: say(lang, "x.lessOther", { bucket: say(lang,
      "x.overlapNote") }), value: c(sum - held), op: "less" });
  }
  steps.push({ text: word, value: c(held), op: "total" });
  return { id: `dimport:held:${which}`, title: word,
    subject: say(lang, "title"), summary: say(lang, "x.overlapNote"),
    result: { label: word, value: c(held) },
    inputs: [{ label: say(lang, "x.fromBatches"),
      value: c(perBatch.length), from: say(lang, "title") }],
    rules: [rule(lang, "x.ruleNew")], steps, notComputed: [],
    scope: say(lang, "x.scope") };
}
