import { fils } from "@payroll/engine";
import {
  count,
  money,
  type Explanation,
} from "../components/explain/types";
import type { WordKey } from "./words";

type Say = (key: WordKey, vars?: Record<string, string | number>) => string;

/**
 * The working behind a journal file's totals, built from the same
 * numbers the page and the log show, so the figure and its working
 * cannot differ. Plain data in, plain data out; the debits of each
 * journal are added and must equal the file's debits (and its credits).
 */
export function fileExplain(say: Say, p: { id: string; name: string;
  perJournal: readonly { number: string; debit: bigint }[];
  debit: bigint; credit: bigint; records: number; sample: boolean })
  : Explanation {
  const total = p.perJournal.reduce((a, j) => a + j.debit, 0n);
  return {
    id: `connector:${p.id}:totals`,
    title: say("x.title"),
    subject: say("x.subject", { name: p.name }),
    summary: say("x.summary"),
    result: { label: say("x.total"), value: money(fils(p.debit)) },
    inputs: [
      { label: say("x.journalsIn"),
        value: count(p.perJournal.length, String(p.perJournal.length)),
        from: say(p.sample ? "x.fromSample" : "x.from") },
      { label: say("d.records"), value: count(p.records,
        String(p.records)), from: say("x.from") },
      { label: say("d.credits"), value: money(fils(p.credit)),
        from: say("x.from") }],
    rules: [{ text: say("x.rule"), status: "convention",
      statusLabel: null, citation: say("x.rulePlace") }],
    steps: [...p.perJournal.map((j) => ({
      text: say("x.journal", { id: j.number }),
      value: money(fils(j.debit)), op: "add" as const })),
    { text: say("x.total"), value: money(fils(total)),
      op: "total" as const }],
    notComputed: [say("x.notComputed")],
    scope: say("x.scope"),
  };
}
