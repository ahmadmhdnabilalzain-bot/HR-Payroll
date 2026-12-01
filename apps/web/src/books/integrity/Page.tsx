import { fils, type IntegrityFrequency } from "@payroll/engine";
import { Suspense, useMemo } from "react";
import { useDemo } from "../../demo/state";
import { hrefOf } from "../../demo/route";
import { formatDate, formatNumber } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { maySee } from "../../ledger/LedgerView";
import b from "../../ui/button.module.css";
import { RowLink } from "../../ui/RowLink";
import { Outside } from "../../shell/Outside";
import { useToast } from "../../ui/Toast";
import { Card, SectionHeader } from "../../ui/kit";
import { Empty, Loading, ReportPage, type Cell } from "../../ui/templates";
import { useBooks } from "../api";
import { checkExplain, figureExplain } from "./explain";
import { countsOf, dueOf, runIntegrity, runsOf } from "./model";
import { whyNotIntegrity } from "./rules";
import { checkWord, useSay, whyWord, type Say } from "./words";
import s from "../../ledger/ledger.module.css";
import ip from "./integrity-page.module.css";

const FREQ: readonly IntegrityFrequency[] = ["off", "daily", "weekly",
  "monthly"];

function Body() {
  const books = useBooks();
  const { api, log } = books;
  const say = useSay();
  const toast = useToast();
  const { lang } = useLocale();
  const { journals } = api.ledger;
  const period = api.today.slice(0, 7);
  const r = useMemo(() => runIntegrity(journals, api.s.ledgerLog,
    api.mode), [journals, api.s.ledgerLog, api.mode]);
  const due = dueOf(log, api.today);
  const runs = runsOf(log);
  const date = (d: string): string => formatDate(d, lang);
  const num = (id: string): string => api.ledger.byId.get(id)?.number ?? id;
  const result = (ok: boolean, n: number): string => ok
    ? say("result.ok") : say("result.bad", { n: formatNumber(n, lang) });
  const send = (step: Parameters<typeof books.add>[0]): boolean => {
    const why = whyNotIntegrity(log, { ...step, by: api.me,
      on: api.today } as never);
    if (why !== null) {
      toast.show(say(whyWord(why)));
      return false;
    }
    books.add(step);
    return true;
  };
  const run = (): void => {
    const n = r.findings.length;
    if (send({ kind: "integrity-run", period, checked: r.checked,
      findings: n, counts: countsOf(r), ok: r.ok })) {
      toast.show(say("run.done"));
    }
  };
  const passed = r.checks.filter((c) => c.pass).length;
  const diff = (code: string): bigint => r.findings.filter((f) =>
    f.code === code).reduce((t, f) => t + (f.difference ?? 0n), 0n);
  const rows: Cell[][] = r.checks.map((c) => [say(checkWord(c.code)),
    say(c.pass ? "pass" : c.code === "EMPTY_JOURNAL" ? "warn" : "fail"),
    formatNumber(c.findings, lang),
    (c.code === "JOURNAL_UNBALANCED" || c.code === "TRIAL_OUT") &&
      !c.pass ? { fils: fils(diff(c.code) < 0n ? -diff(c.code)
        : diff(c.code)) } : ""]);
  const links: Link[] = r.findings.flatMap((f): Link[] =>
    f.journalIds.length === 0 ? [{ key: f.code, f, id: null }]
      : f.journalIds.slice(0, 20).map((id) => ({
        key: `${f.code}:${f.ref}:${id}`, f, id })));
  const mayAct = api.canAct;
  return (
    <ReportPage title={say("title")}
      period={say("asof", { date: date(api.today) })}
      figure={{ label: say("figure"),
        value: <span className="tabular">{say("figure.value", {
          n: formatNumber(passed, lang),
          total: formatNumber(r.checks.length, lang) })}</span>,
        explanation: figureExplain(r, period, say) }}
      chart={(
        <>
          <Card as="section" ariaLabel={say("run")} pad="md"
            className={ip.body}>
            <p className={s.note}>{say("lede")}</p>
            <p className={s.note}>{say("checked", {
              n: formatNumber(r.checked, lang) })}</p>
            {runs[0] === undefined ? <Empty compact title={say("ran.none")} />
              : <p className={s.note}>{say("ran.last", { date: date(runs[0].on),
                result: result(runs[0].ok, runs[0].findings) })}</p>}
            <div className={s.acts}>
              <button type="button" className={`${b.btn} ${b.primary}`}
                disabled={!mayAct} onClick={run}>{say("run")}</button>
            </div>
          </Card>
          <Findings r={r} links={links} say={say} num={num} />
          <Card as="section" ariaLabel={say("schedule.title")} pad="md"
            className={ip.body}>
            <SectionHeader title={say("schedule.title")} />
            {due.due && <p className={s.alert} role="status">
              {say("schedule.due")}</p>}
            <div className={s.field}>
              <label htmlFor="integrity-freq">{say("schedule.label")}</label>
              <select id="integrity-freq" className={s.select}
                value={due.frequency} disabled={!mayAct}
                onChange={(e) => send({ kind: "integrity-schedule",
                  frequency: e.target.value as IntegrityFrequency })}>
                {FREQ.map((f) => <option key={f} value={f}>
                  {say(`schedule.${f}`)}</option>)}
              </select>
            </div>
            {due.nextDue !== null && <p className={s.note}>
              {say("schedule.next", { date: date(due.nextDue) })}</p>}
            <p className={s.note}>{say("schedule.demo")}</p>
          </Card>
          <div data-static="">
          <Card as="section" ariaLabel={say("history.title")} pad="md"
            className={ip.body}>
            <SectionHeader title={say("history.title")} />
            {runs.length === 0
              ? <Empty compact title={say("history.none")} /> : (
              <ul className={s.list}>
                {runs.map((x) => (
                  <li key={x.seq} className={s.item}>
                    {say("history.row", { date: date(x.on),
                      period: x.period, result: result(x.ok, x.findings),
                      n: formatNumber(x.checked, lang) })}</li>
                ))}
              </ul>
            )}
          </Card>
          </div>
        </>
      )}
      columns={[{ label: say("col.check") }, { label: say("col.result") },
        { label: say("col.findings"), end: true },
        { label: say("col.difference"), end: true, money: true }]}
      rows={rows}
      explain={(i, j) => {
        const c = r.checks[i];
        return j === 0 && c !== undefined
          ? checkExplain(c, r, period, say) : undefined;
      }}
      csvName="books-integrity.csv" />
  );
}

interface Link {
  key: string;
  f: { code: string; ref: string };
  id: string | null;
}

function Findings(p: { r: ReturnType<typeof runIntegrity>;
  links: readonly Link[]; say: Say; num: (id: string) => string }) {
  const { r, links, say, num } = p;
  return (
    <div data-static={r.findings.length === 0 ? "" : undefined}>
    <Card as="section" ariaLabel={say("findings.title")} pad="md"
      className={ip.body}>
      <SectionHeader title={say("findings.title")} />
      {r.findings.length === 0
        ? <Empty compact title={say("findings.none")} /> : (
        <ul className={s.list}>
          {links.map((x) => {
            const what = say("finding.row", { check: say(checkWord(
              x.f.code)), ref: x.f.ref === "trial"
              ? say("finding.trial") : x.f.ref });
            return (
              <li key={x.key} className={s.item}>
                {x.id === null ? <span>{what}</span> : (
                  <RowLink href={hrefOf("ledger", "journals", x.id)}
                    label={`${what}, ${say("finding.open",
                      { n: num(x.id) })}`}>
                    <span className={s.link}>{what}</span>{" "}
                    <span className={s.note}>{num(x.id)}</span>
                  </RowLink>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
    </div>
  );
}

/** `#/books/integrity`: the books checked against themselves. */
export function IntegrityPage(_p: { rest: string[] }) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={say("loading")} page />}>
      <Body />
    </Suspense>
  );
}
