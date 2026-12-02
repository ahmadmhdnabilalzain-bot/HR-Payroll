import { fils } from "@payroll/engine";
import { useMemo, useState } from "react";
import { ExplainLink } from "../components/explain";
import { downloadText } from "../lib/download";
import { RUN } from "../ledger/sources";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { amountsHidden } from "../ui/mask";
import { Card, SectionHeader, StatTile } from "../ui/kit";
import { Banner } from "./Banner";
import { fileExplain } from "./explain";
import {
  sentKey,
  sentKeys,
  type ConnDraftEvent,
  type ConnectorInfo,
  type Why,
} from "./model";
import { lastDayOf, runJournals, type JournalRun } from "./run";
import { whySend } from "./state";
import { useConn } from "./useConn";
import { useSay, whyWord, type Say, type WordKey } from "./words";
import l from "../ledger/ledger.module.css";
import s from "./connectors.module.css";

type Failure = { code: string; journal?: string; accounts?: string[] };

/** What stopped a file, in words. */
function refusal(say: Say, f: Failure): string {
  return say(`f.${f.code}` as WordKey, { id: f.journal ?? "",
    accounts: (f.accounts ?? []).join(", ") });
}

/**
 * The journal file of one connector for a period. With the connectors
 * switch off it is the base demo run, which logs the run. With it on, the
 * preview and the send to the demo outbox.
 */
export function RunPanel(p: { info: ConnectorInfo }) {
  const api = useConn();
  return api.on ? <PreviewRun info={p.info} /> : <DemoRun info={p.info} />;
}

/**
 * The preview of one connector's journal file for the period. Preview makes
 * the file, reads it back and shows its lines and totals; it logs nothing.
 * Send puts the previewed file in the demo outbox and adds a log line.
 * The demo outbox is on this page only: no real system receives a file.
 * With amounts hidden nothing is made.
 */
function PreviewRun(p: { info: ConnectorInfo }) {
  const { info } = p;
  const api = useConn();
  const say = useSay();
  const hidden = amountsHidden(api.s);
  const [from, setFrom] = useState(`${RUN}-01`);
  const [to, setTo] = useState(lastDayOf(RUN));
  const [made, setMade] = useState<JournalRun | null>(null);
  const [stop, setStop] = useState<Failure | null>(null);
  const [refused, setRefused] = useState<Why | null>(null);
  const dates = from <= to;
  const books = useMemo(() => api.journals.filter((j) => j.date >= from &&
    j.date <= to), [api.journals, from, to]);
  const sentBefore = made !== null &&
    sentKeys(api.conn).has(sentKey(info.id, made.hash));
  const changed = (next: () => void): void => {
    next();
    setMade(null);
    setStop(null);
    setRefused(null);
  };
  const preview = (): void => {
    const r = runJournals(info.id, books, from, to, api.conn, api.client);
    if (!r.ok) {
      setMade(null);
      setStop(r);
      return;
    }
    setStop(null);
    setRefused(null);
    setMade(r);
  };
  const send = (): void => {
    if (made === null) return;
    const event = { ...made.step, by: api.me, on: api.today } as
      ConnDraftEvent;
    const why = whySend(api.conn, event);
    if (why !== null) {
      setRefused(why);
      return;
    }
    setRefused(null);
    api.send(made.step);
  };
  const explain = made === null ? undefined : fileExplain(say,
    { id: `${info.id}:${made.hash.slice(0, 12)}`, name: info.name,
      perJournal: made.perJournal, debit: made.debit,
      credit: made.credit, records: made.records, sample: made.sample });
  return (
    <Card as="section" ariaLabel={say("d.run.on")}>
      <SectionHeader title={say("d.run.on")} />
      <p className={s.note}>{say("d.runLede.on")}</p>
      <div className={s.row}>
        <div className={l.field}>
          <label htmlFor="cn-from">{say("d.from")}</label>
          <input id="cn-from" type="date" className={l.input} value={from}
            onChange={(e) => changed(() => setFrom(e.target.value))} />
        </div>
        <div className={l.field}>
          <label htmlFor="cn-to">{say("d.to")}</label>
          <input id="cn-to" type="date" className={l.input} value={to}
            onChange={(e) => changed(() => setTo(e.target.value))} />
        </div>
      </div>
      {!dates && <Banner tone="attention" role="alert">
        {say("d.badDates")}</Banner>}
      {hidden ? <Banner tone="attention" role="alert">{say("d.hidden")}
        </Banner>
        : dates && books.length === 0
          ? <p className={s.note}>{say("d.sample")}</p> : null}
      {!hidden && stop !== null && <Banner tone="attention" role="alert">
        {refusal(say, stop)}</Banner>}
      {!hidden && refused !== null && <Banner tone="attention"
        role="alert">{say(whyWord(refused))}</Banner>}
      <div className={s.acts}>
        <button type="button" className={`${b.btn} ${b.secondary}`}
          disabled={hidden || !dates} onClick={preview}>
          {say("d.runBtn.on")}</button>
        {made !== null && !hidden && (
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => downloadText(made.file, made.text,
              "text/csv;charset=utf-8")}>{say("d.download")}</button>)}
        {made !== null && !hidden && (
          <button type="button" className={`${b.btn} ${b.primary}`}
            disabled={!api.mayAct || sentBefore} onClick={send}>
            {say("d.sendBtn")}</button>)}
      </div>
      <p className={s.note}>{say("d.sendNote")}</p>
      {made !== null && !hidden && (
        <div role="status">
          <p className={s.note}>{sentBefore
            ? say("d.sent", { file: made.file, records: made.records })
            : say("d.done.on", { file: made.file, records: made.records })}</p>
          <SectionHeader level={3} title={say("d.lines")} />
          <div className={s.scroll} role="region" tabIndex={0}
            aria-label={say("d.lines")}>
            <table className={l.table}>
              <thead><tr>
                {(["journal", "account", "name", "debits", "credits"] as
                  const).map((k) => (
                  <th key={k} scope="col">{say(`d.lines.${k}` as WordKey)}
                  </th>))}
              </tr></thead>
              <tbody>
                {made.lines.map((x, i) => (
                  <tr key={i}>
                    <td>{x.number}</td>
                    <td>{x.account}</td>
                    <td>{x.name}</td>
                    <td><Money tween={false} value={fils(x.debit)} /></td>
                    <td><Money tween={false} value={fils(x.credit)} /></td>
                  </tr>))}
              </tbody>
            </table>
          </div>
          <SectionHeader level={3} title={say("d.result")} />
          <div className={s.stats}>
            <StatTile flat label={say("d.journals")} value={made.journals} />
            <StatTile flat label={say("d.records")} value={made.records} />
            <StatTile flat label={say("d.debits")}
              value={<Money value={fils(made.debit)} tween={false} />} />
            <StatTile flat label={say("d.credits")}
              value={<Money value={fils(made.credit)} tween={false} />} />
          </div>
          <p className={s.note}>{say("d.ties")}</p>
          <p className={s.note}>{say("d.booksTie")}</p>
          <ExplainLink explanation={explain}>{say("x.link")}</ExplainLink>
        </div>)}
    </Card>
  );
}

/**
 * The base demo run of the journal file (switch off): make it for the
 * dates, read it back, check debits equal credits, log it. With amounts
 * hidden no file is made (a file with amounts cannot be hidden once
 * downloaded).
 */
function DemoRun(p: { info: ConnectorInfo }) {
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
    setStop(null);
    setMade(r);
    api.add(r.step);
  };
  const explain = made === null ? undefined : fileExplain(say,
    { id: `${info.id}:${made.hash.slice(0, 12)}`, name: info.name,
      perJournal: made.perJournal, debit: made.debit,
      credit: made.credit, records: made.records, sample: made.sample });
  return (
    <Card as="section" ariaLabel={say("d.run")}>
      <SectionHeader title={say("d.run")} />
      <p className={s.note}>{say("d.runLede")}</p>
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
      {!dates && <Banner tone="attention" role="alert">
        {say("d.badDates")}</Banner>}
      {hidden ? <Banner tone="attention" role="alert">{say("d.hidden")}
        </Banner>
        : dates && books.length === 0
          ? <p className={s.note}>{say("d.sample")}</p> : null}
      {!hidden && stop !== null && <Banner tone="attention" role="alert">
        {refusal(say, stop)}</Banner>}
      <div className={s.acts}>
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
          <p className={s.note}>{say("d.done", { file: made.file,
            records: made.records })}</p>
          <SectionHeader level={3} title={say("d.result")} />
          <div className={s.stats}>
            <StatTile flat label={say("d.journals")} value={made.journals} />
            <StatTile flat label={say("d.records")} value={made.records} />
            <StatTile flat label={say("d.debits")}
              value={<Money value={fils(made.debit)} tween={false} />} />
            <StatTile flat label={say("d.credits")}
              value={<Money value={fils(made.credit)} tween={false} />} />
          </div>
          <p className={s.note}>{say("d.ties")}</p>
          <ExplainLink explanation={explain}>{say("x.link")}</ExplainLink>
        </div>)}
    </Card>
  );
}
