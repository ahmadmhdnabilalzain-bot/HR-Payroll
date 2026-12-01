import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { ExplainLink } from "../components/explain";
import { downloadText } from "../lib/download";
import { RUN } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { amountsHidden } from "../ui/mask";
import { fileExplain } from "./explain";
import type { ConnDraftEvent, ConnectorInfo } from "./model";
import { lastDayOf, runJournals, type JournalRun } from "./run";
import { whyNot } from "./state";
import { useConn } from "./useConn";
import { useSay, type Say, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

type Failure = { code: string; journal?: string; accounts?: string[] };

/** What stopped a file, in words. */
function refusal(say: Say, f: Failure): string {
  return say(`f.${f.code}` as WordKey, { id: f.journal ?? "",
    accounts: (f.accounts ?? []).join(", ") });
}

/**
 * The demo run of the journal file: make it for the dates, read it back,
 * check debits equal credits, log it. With amounts hidden no file is
 * made (a file with amounts cannot be hidden once downloaded).
 */
export function RunPanel(p: { info: ConnectorInfo }) {
  const { info } = p;
  const api = useConn();
  const say = useSay();
  const hidden = amountsHidden(api.s);
  const [from, setFrom] = useState(`${RUN}-01`);
  const [to, setTo] = useState(lastDayOf(RUN));
  const [made, setMade] = useState<JournalRun | null>(null);
  const [stop, setStop] = useState<Failure | null>(null);
  const dates = from <= to;
  const books = useMemo(() => api.journals.filter((j) => j.date >= from &&
    j.date <= to), [api.journals, from, to]);
  const run = (): void => {
    const r = runJournals(info.id, books, from, to, api.conn, api.client);
    if (!r.ok) {
      setMade(null);
      setStop(r);
      return;
    }
    const draft = { ...r.step, by: api.me, on: api.today } as ConnDraftEvent;
    if (whyNot(api.conn, draft) === "already-sent") {
      setMade(null);
      setStop({ code: "already-sent" });
      return;
    }
    setStop(null);
    setMade(r);
    api.add(r.step);
  };
  const explain = made === null ? undefined : fileExplain(say,
    { id: `${info.id}:${made.hash.slice(0, 12)}`, name: info.name,
      perJournal: made.perJournal, debit: made.debit,
      credit: made.credit, records: made.records, sample: made.sample });
  return (
    <section className={l.card} aria-label={say("d.run")}>
      <h2 className={l.h2}>{say("d.run")}</h2>
      <p className={l.note}>{say("d.runLede")}</p>
      <div className={s.row}>
        <div className={l.field}>
          <label htmlFor="cn-from">{say("d.from")}</label>
          <input id="cn-from" type="date" className={l.input} value={from}
            onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className={l.field}>
          <label htmlFor="cn-to">{say("d.to")}</label>
          <input id="cn-to" type="date" className={l.input} value={to}
            onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>
      {!dates && <p className={l.alert} role="alert">
        {say("d.badDates")}</p>}
      {hidden ? <p className={l.alert} role="alert">{say("d.hidden")}</p>
        : dates && books.length === 0
          ? <p className={l.note}>{say("d.sample")}</p> : null}
      {!hidden && stop !== null && <p className={l.alert} role="alert">
        {refusal(say, stop)}</p>}
      <div className={l.acts}>
        <button type="button" className={`${b.btn} ${b.primary}`}
          disabled={hidden || !dates || !api.mayAct} onClick={run}>
          {say("d.runBtn")}</button>
        {made !== null && !hidden && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => downloadText(made.file, made.text,
              "text/csv;charset=utf-8")}>{say("d.download")}</button>)}
      </div>
      {made !== null && !hidden && (
        <div role="status">
          <p className={l.note}>{say("d.done", { file: made.file,
            records: made.records })}</p>
          <h3 className={l.h2}>{say("d.result")}</h3>
          <dl className={l.sums}>
            <div><dt>{say("d.journals")}</dt><dd>{made.journals}</dd></div>
            <div><dt>{say("d.records")}</dt><dd>{made.records}</dd></div>
            <div><dt>{say("d.debits")}</dt>
              <dd><Money value={fils(made.debit)} tween={false} /></dd></div>
            <div><dt>{say("d.credits")}</dt>
              <dd><Money value={fils(made.credit)} tween={false} /></dd>
            </div>
          </dl>
          <p className={l.note}>{say("d.ties")}</p>
          <ExplainLink explanation={explain}>{say("x.link")}</ExplainLink>
        </div>)}
    </section>
  );
}
