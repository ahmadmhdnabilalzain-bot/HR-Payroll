import {
  CLOSE_STEPS,
  fils,
  type CloseChecklist,
  type CloseEvidence,
  type CloseStepId,
} from "@payroll/engine";
import { hrefOf } from "../../demo/route";
import type { Explanation } from "../../components/explain/types";
import { count, money, text } from "../../components/explain/types";
import { trialOf } from "../../ledger/derive";
import { RUN, reconIn, type LedgerApi } from "../../ledger/sources";
import { waitingJournals } from "../../ledger/state";
import type { BooksEvent } from "../types";
import { integrityState, recurringRuns } from "./model";
import type { Say, WordKey } from "./words";

export interface StepFact {
  evidence: CloseEvidence;
  /** The words for what the books say, with their figures. */
  key: WordKey;
  vars: Record<string, string | number>;
  /** Money behind the step, in fils, with its label. */
  money: { label: WordKey; fils: bigint }[];
  links: { label: WordKey; href: string }[];
}

const ledgerLink = (label: WordKey, ...rest: string[]) =>
  ({ label, href: hrefOf("ledger", ...rest) });

/** What the books say about each step of a month. Pure over the demo. */
export function factsOf(api: LedgerApi, log: readonly BooksEvent[],
  period: string): Record<CloseStepId, StepFact> {
  const js = api.ledger.journals;
  const own = (id: string) => js.find((j) => j.id === id);
  const run = own(`auto:pay-run:${period}`);
  const file = own(`auto:file:${period}`);
  const waiting = waitingJournals(api.s.ledgerLog).filter((j) =>
    j.date.slice(0, 7) === period);
  const recon = period === RUN ? reconIn(api.d, api.s) : null;
  const runs = recurringRuns(log, period);
  const integ = integrityState(log, period);
  const balanced = trialOf(js, api.mode, true).balanced;
  const diff = recon?.file?.difference ?? 0n;
  const f = (evidence: CloseEvidence, key: WordKey,
    more: Partial<StepFact> = {}): StepFact => ({ evidence, key, vars: {},
    money: [], links: [], ...more });
  return {
    "pay-run": run === undefined ? f("unmet", "ev.pay-run.unmet")
      : f("met", "ev.pay-run.met", { money: [{ label: "x.journal",
        fils: run.total }], links: [{ label: "x.link.journal",
        href: hrefOf("ledger", "journals", run.id) }] }),
    "pay-file": file === undefined ? f("unmet", "ev.pay-file.unmet")
      : f("met", "ev.pay-file.met", { money: [{ label: "x.journal",
        fils: file.total }], links: [{ label: "x.link.journal",
        href: hrefOf("ledger", "journals", file.id) }] }),
    "statement": recon === null || !recon.signed
      ? f(diff !== 0n ? "problem" : "unmet", diff !== 0n
        ? "ev.statement.problem" : "ev.statement.unmet",
      { money: diff === 0n ? [] : [{ label: "x.difference",
        fils: diff < 0n ? -diff : diff }],
      links: [{ label: "x.link.recon",
        href: hrefOf("pay-run", "recon") }] })
      : f("met", "ev.statement.met", { links: [{ label: "x.link.recon",
        href: hrefOf("pay-run", "recon") }] }),
    "bills": f("manual", "ev.bills.manual",
      { links: [{ label: "x.link.bills",
        href: hrefOf("payables", "bills") }] }),
    "recurring": runs > 0 ? f("met", "ev.recurring.met", { vars: { n: runs } })
      : f("manual", "ev.recurring.manual"),
    "journals": waiting.length === 0 ? f("met", "ev.journals.met",
      { links: [ledgerLink("x.link.journals", "journals")] })
      : f("unmet", "ev.journals.unmet", { vars: { n: waiting.length },
        links: [ledgerLink("x.link.journals", "journals")] }),
    "accruals": f("manual", "ev.accruals.manual"),
    "integrity": integ === "fail" ? f("problem", "ev.integrity.problem",
      { links: [{ label: "x.link.integrity",
        href: hrefOf("books", "integrity") }] })
      : !balanced ? f("problem", "ev.trial.problem",
        { links: [ledgerLink("x.link.trial", "trial")] })
        : integ === "pass" ? f("met", "ev.integrity.met", { links: [{
          label: "x.link.integrity", href: hrefOf("books",
            "integrity") }] })
          : f("unmet", "ev.integrity.unmet", { links: [{
            label: "x.link.integrity",
            href: hrefOf("books", "integrity") }] }),
  };
}

export const evidenceOf = (facts: Record<CloseStepId, StepFact>)
  : Record<CloseStepId, CloseEvidence> => Object.fromEntries(
  CLOSE_STEPS.map((d) => [d.id, facts[d.id].evidence])) as
  Record<CloseStepId, CloseEvidence>;

/** The explain drawer's contents for one step: figures and evidence. */
export function explainStep(p: { say: Say; period: string; month: string;
  row: CloseChecklist["steps"][number]; fact: StepFact; who: string;
  when: string; deps: string }): Explanation {
  const { say, row, fact } = p;
  const step = say(`step.${row.id}` as WordKey);
  const state = say(`state.${row.status}` as WordKey);
  const detail = say(fact.key, fact.vars);
  return {
    id: `close:${p.period}:${row.id}`,
    title: say("x.title", { step }),
    subject: p.month,
    summary: say("x.summary", { step, month: p.month, state }),
    result: { label: say("x.result"), value: text(state) },
    inputs: [
      { label: say("x.evidence"), value: text(detail),
        from: say(fact.evidence === "manual" ? "x.from.person"
          : fact.key.startsWith("ev.recurring") ||
            fact.key.startsWith("ev.integrity") ? "x.from.books"
            : "x.from.ledger") },
      ...fact.money.map((m) => ({ label: say(m.label),
        value: money(fils(m.fils)), from: say("x.from.ledger") })),
      ...(fact.key === "ev.journals.unmet" ? [{ label: say("x.waiting"),
        value: count(Number(fact.vars["n"] ?? 0),
          String(fact.vars["n"] ?? 0)), from: say("x.from.ledger") }]
        : []),
      { label: say("x.tick"), value: text(row.tick === null
        ? say("x.none") : p.who + ", " + p.when),
      from: say("x.from.person") }],
    rules: [{ text: say("x.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: detail }, ...(p.deps === "" ? []
      : [{ text: p.deps }])],
    notComputed: [say("x.not")],
    scope: say("x.scope"),
  };
}
