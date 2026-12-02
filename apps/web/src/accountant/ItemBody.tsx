import { fils } from "@payroll/engine";
import { useDemo } from "../demo/state";
import { formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { cell, sourceWord, useAcct } from "../ledger/bits";
import type { Journal } from "../ledger/derive";
import { statusesOf } from "../ledger/periods";
import { useLedger } from "../ledger/sources";
import { useSay as useLedgerSay } from "../ledger/words";
import { Money } from "../ui/Money";
import { Card } from "../ui/kit";
import { PageHead, ReportPage } from "../ui/templates";
import { plainJournals, reportOf } from "./choices";
import { journalExplanation, periodExplanation } from "./explain";
import { Facts } from "./Facts";
import type { Share } from "./model";
import { useWork } from "./useWork";
import s from "./accountant.module.css";

/** The words of a share's item, for lists and headings. */
export function useItemLabel(): (x: Pick<Share, "kind" | "ref">) => string {
  const { lang } = useLocale();
  const { ledger } = useLedger();
  const w = useWork();
  return (x) => x.kind === "period" ? formatMonth(x.ref, lang)
    : x.kind === "report" ? reportOf(x.ref)?.label[lang] ?? x.ref
      : w.say("x.journal", { n: ledger.byId.get(x.ref)?.number ?? x.ref });
}

function JournalItem(p: { j: Journal }) {
  const { j } = p;
  const w = useWork();
  const acct = useAcct();
  const lsay = useLedgerSay();
  const say = w.say;
  const rows = j.lines.map((l) => [acct(l.account), cell(l.debit),
    cell(l.credit)]);
  return (
    <ReportPage title={say("x.journal", { n: j.number })}
      period={lsay(sourceWord(j.source))}
      figure={{ label: say("col.total"), explanation: journalExplanation(
        j, acct, say), value: <Money value={fils(j.total)} size="lg"
        tween={false} /> }}
      chart={(
        <Card as="section" pad="md" informational
          ariaLabel={say("i.status")}>
          <Facts items={[{ label: say("i.status"),
            value: say("i.posted") },
          { label: say("i.period"), value: j.period },
          { label: say("i.source"), value: lsay(sourceWord(j.source)) },
          { label: say("i.entry"), value: w.date(j.postingDate) }]} />
        </Card>)}
      columns={[{ label: say("col.account") },
        { label: say("col.debit"), end: true, money: true },
        { label: say("col.credit"), end: true, money: true }]}
      rows={rows}
      total={[say("col.total"), { fils: fils(j.total) },
        { fils: fils(j.total) }]}
      csvName={`journal-${j.number}.csv`} />
  );
}

function PeriodItem(p: { period: string }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const { ledger } = useLedger();
  const lsay = useLedgerSay();
  const say = useWork().say;
  const js = plainJournals(ledger.journals).filter((j) =>
    j.period === p.period);
  const total = js.reduce((n, j) => n + j.total, 0n);
  const title = formatMonth(p.period, lang);
  const st = statusesOf(state.ledgerLog)(p.period);
  return (
    <ReportPage title={title} period={say("k.period")}
      figure={{ label: say("col.total"), explanation: js.length === 0
        ? undefined : periodExplanation(p.period, title, js, say),
      value: <Money value={fils(total)} size="lg" tween={false} /> }}
      chart={(
        <Card as="section" pad="md" informational
          ariaLabel={say("i.periodState")}>
          <Facts items={[{ label: say("i.periodState"),
            value: say(`i.${st}`) }]} />
        </Card>)}
      columns={[{ label: say("col.journal") }, { label: say("col.source") },
        { label: say("col.amount"), end: true, money: true }]}
      rows={js.map((j) => [j.number, lsay(sourceWord(j.source)),
        { fils: fils(j.total) }])}
      total={[say("col.total"), "", { fils: fils(total) }]}
      note={js.length === 0 ? say("i.noJournals") : undefined}
      csvName={`period-${p.period}.csv`} />
  );
}

function ReportItem(p: { refId: string }) {
  const { lang } = useLocale();
  const say = useWork().say;
  const r = reportOf(p.refId);
  return (
    <div className={s.stack}>
      <PageHead title={r?.label[lang] ?? p.refId} />
      <Card pad="md" informational>
        <p className={s.note}>{r?.line[lang] ?? ""}</p>
        <p className={s.note}>{say("i.reportNote")}</p>
      </Card>
    </div>
  );
}

/** What a share points at, read only, in the app's own report page. */
export function ItemBody(p: { share: Share }) {
  const { ledger } = useLedger();
  const say = useWork().say;
  const x = p.share;
  if (x.kind === "period") return <PeriodItem period={x.ref} />;
  if (x.kind === "report") return <ReportItem refId={x.ref} />;
  const j = plainJournals(ledger.journals).find((y) => y.id === x.ref);
  return j === undefined ? <p className={s.note}>{say("i.gone")}</p>
    : <JournalItem j={j} />;
}
