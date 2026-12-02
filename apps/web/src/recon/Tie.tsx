import { fils, type Fils } from "@payroll/engine";
import { ExplainLink } from "../components/explain";
import { sumExplain, type Part } from "../components/explain/sum";
import { money } from "../components/explain/types";
import type { ExpectedTie, ReconPeriod } from "../demo/data/recon-types";
import { formatMonth, formatNumber } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import { Money } from "../ui/Money";
import { useRecon } from "./model";
import { statementTie } from "./tie";
import { useReconWords, type Say } from "./words";
import s from "./recon.module.css";

interface Row {
  text: string;
  value: Fils;
  total?: boolean;
}

function Rows(p: { rows: Row[]; label: string }) {
  return (
    <ul className={s.tie} aria-label={p.label}>
      {p.rows.map((r) => (
        <li key={r.text} data-total={r.total === true ? "" : undefined}>
          <span>{r.text}</span>
          <span className={s.tieFig}><Money value={r.value}
            tween={false} /></span>
        </li>))}
    </ul>
  );
}

/** The expected figure's parts, as rows and as an explanation. */
function expectedRows(say: Say, n: (x: number) => string,
  t: ExpectedTie): Row[] {
  return [
    { text: say("tie.net", { n: n(t.filePeople + t.heldPeople) }),
      value: t.net },
    { text: say("tie.held", { n: n(t.heldPeople) }),
      value: fils(-t.held) },
    { text: say("tie.file", { n: n(t.filePeople) }), value: t.file,
      total: true },
    { text: say("tie.claims", { n: n(t.claimCount) }), value: t.claims },
    { text: say("tie.settle", { n: n(t.settlementCount) }),
      value: t.settlement },
    { text: say("tie.expected"), value: t.expected, total: true },
  ];
}

/**
 * "What the figures are made of": Payroll expected, part by part from
 * the run (net pay, less the pay held out of the salary file, plus the
 * signed-off claims and the leaver's settlement); once the statement is
 * loaded, the difference to what the bank shows, split into settled
 * and open exceptions, and the statement's lines into matched and in
 * an exception. Read only; it shows before the statement is loaded.
 */
export function Tie(p: { period: ReconPeriod }) {
  const { lang } = useLocale();
  const say = useReconWords();
  const r = useRecon(p.period);
  const t = r.data.recon.tie(p.period);
  const n = (x: number): string => formatNumber(x, lang);
  const month = formatMonth(p.period, lang);
  const rows = expectedRows(say, n, t);
  const parts: Part[] = rows.filter((x) => x.total !== true)
    .map((x) => x.value < 0n ? { text: x.text, value: money(fils(-x.value)),
      less: true } : { text: x.text, value: money(x.value) });
  const why = sumExplain({ id: `recon:expected:${p.period}`,
    title: say("tie.why"), subject: r.label,
    summary: say("tie.whySummary", { month }),
    resultLabel: say("tie.expected"), parts, scope: r.label });
  const loaded = r.loaded !== null;
  const st = statementTie(r.result);
  const bankRows: Row[] = [
    { text: say("tie.expected"), value: st.expected },
    { text: say("tie.bank"), value: fils(-st.bank) },
    { text: say("tie.diff"), value: st.difference, total: true },
    { text: say("tie.settled", { n: n(st.settledCount) }),
      value: st.settled },
    { text: say("tie.rounding"), value: st.rounding },
    { text: say("tie.unexplained"), value: st.unexplained, total: true },
  ];
  return (
    <Card container as="section" pad="md" ariaLabel={say("tie.title")}>
      <SectionHeader level={2} title={say("tie.title")} />
      <p className={s.note}>{say("tie.lede", { month })}</p>
      <Rows rows={rows} label={say("tie.expected")} />
      <p className={s.note}>
        <ExplainLink explanation={why}>{say("tie.why")}</ExplainLink></p>
      {loaded ? (
        <>
          <SectionHeader level={3} title={say("tie.bankTitle")} />
          <Rows rows={bankRows} label={say("tie.bankTitle")} />
          <p className={s.note}>{say("tie.open", {
            n: n(st.openCount) })}: <Money value={st.open}
            tween={false} />. {say("tie.lines", { lines: n(st.lines),
            matched: n(st.matchedLines), exc: n(st.exceptionLines) })}</p>
        </>
      ) : <p className={s.note}>{say("tie.waiting")}</p>}
    </Card>
  );
}
