import { fils } from "@payroll/engine";
import type { Explanation } from "../components/explain/types";
import type { Journal } from "../ledger/derive";
import type { Say } from "./words";

/**
 * The working behind a shared figure, plain data: a journal's total is
 * the sum of its debit lines; a period's total is the sum of the payroll
 * journals posted in it. The sum check in the explain panel adds the
 * steps and must meet the total, exactly (fils as bigint).
 */
const base = (id: string, title: string, summary: string, total: bigint,
  say: Say): Omit<Explanation, "inputs" | "steps"> => ({ id, title,
  subject: say("x.subject"), summary,
  result: { label: say("col.total"), value: { kind: "money",
    fils: fils(total) } }, rules: [], notComputed: [],
  scope: say("x.scope") });

export function journalExplanation(j: Journal, acct: (c: string) => string,
  say: Say): Explanation {
  const debits = j.lines.filter((l) => l.debit !== 0n);
  return { ...base(`accountant:journal:${j.id}`, say("x.journal",
    { n: j.number }), say("x.journalSum"), j.total, say),
  inputs: debits.map((l) => ({ label: acct(l.account),
    value: { kind: "money" as const, fils: fils(l.debit) },
    from: say("x.line") })),
  steps: [...debits.map((l) => ({ text: acct(l.account),
    value: { kind: "money" as const, fils: fils(l.debit) },
    op: "add" as const })),
  { text: say("col.total"), value: { kind: "money", fils: fils(j.total) },
    op: "total" }] };
}

export function periodExplanation(period: string, title: string,
  js: readonly Journal[], say: Say): Explanation {
  const total = js.reduce((n, j) => n + j.total, 0n);
  return { ...base(`accountant:period:${period}`, title,
    say("x.periodSum"), total, say),
  inputs: js.map((j) => ({ label: j.number,
    value: { kind: "money" as const, fils: fils(j.total) },
    from: say("x.from") })),
  steps: [...js.map((j) => ({ text: j.number,
    value: { kind: "money" as const, fils: fils(j.total) },
    op: "add" as const })),
  { text: say("col.total"), value: { kind: "money", fils: fils(total) },
    op: "total" }] };
}
