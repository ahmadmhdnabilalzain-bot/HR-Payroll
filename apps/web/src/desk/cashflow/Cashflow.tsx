import { useState } from "react";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Money } from "../../ui/Money";
import {
  Card, SectionHeader, StatTile, StatusChip,
} from "../../ui/kit";
import { Target, Wallet } from "../../ui/kit/icons";
import { financeOf, useDeskLite } from "../ctx";
import { PortNote } from "../PortNote";
import { Basis, Page, useDo } from "../ui";
import s from "../desk.module.css";
import own from "./Cashflow.module.css";
import { demoBalance, demoReceivables } from "./demo-adapter";
import { cashflowDoc } from "./doc";
import { Explain } from "./Explain";
import { DEFAULT_RUNS, forecast, IDEA, MAX_RUNS, parseMargin, shortRuns,
  type Pick, type Run } from "./model";
import { useWords } from "./words";

/**
 * `#/desk/cashflow`: the next pay dates against the bank balance and the
 * receipts expected before each. It forecasts and alerts only: no
 * financing, no lending, no credit, no transfer. A date that may fall
 * short offers a task for Finance, booked by a person. The alert margin
 * is the company's own setting. Every figure has a "Why this figure".
 */
export function Cashflow(_p: { rest: string[] }) {
  const c = useDeskLite();
  const { state } = useDemo();
  const say = useWords();
  const { lang } = useLocale();
  const act = useDo();
  const [runs, setRuns] = useState(DEFAULT_RUNS);
  const [pick, setPick] = useState<Pick | null>(null);
  const [draft, setDraft] = useState("");
  const [bad, setBad] = useState(false);
  const bal = demoBalance(c).read();
  const rec = demoReceivables(c).read();
  const f = forecast(c, bal, rec, state, runs);
  const short = shortRuns(f);
  const day = (iso: string): string => formatDate(iso, lang);
  const why = (what: string, p: Pick) => (
    <button type="button" className={`${b.btn} ${b.secondary}`}
      aria-label={say("whyFor", { what })} onClick={() => setPick(p)}>
      {say("why")}</button>);
  const save = (): void => {
    const m = parseMargin(draft);
    setBad(m === null);
    if (m === null) return;
    act.log({ idea: IDEA, kind: "margin-set", ref: "margin",
      data: { fils: Number(m) } }, say("marginSaved"));
    setDraft("");
  };
  return (
    <Page id="cashflow" title={say("title")} lede={say("lede")}
      state={short.length === 0 ? { word: say("stateOk"), tone: "success" }
        : { word: say("stateShort", { n: short.length }),
          tone: "warning" }}
      actions={<DownloadDoc filename="cash-flow-forecast"
        doc={() => cashflowDoc(f, say, lang)} />}>
      <p className={s.warn} role="note">{say("scope")}</p>
      <PortNote adapter={bal.adapter} />
      <ul className={own.totals}>
        <li><StatTile icon={Wallet}
          label={say("balanceLine", { date: day(f.balanceAsOf) })}
          value={<Money value={f.balance} size="md" />}
          sub={why(say("ex.balance"), { kind: "balance" })} /></li>
        <li><StatTile icon={Target} label={say("marginLine")}
          value={<Money value={f.margin} size="md" />}
          sub={why(say("ex.margin"), { kind: "margin" })} /></li>
      </ul>
      {!f.marginSet && <p className={own.meta}>{say("marginNone")}</p>}
      <Card container>
        <div className={own.row}>
          <label className={s.field}>{say("marginLabel")}
            <input className={s.input} inputMode="decimal" value={draft}
              onChange={(e) => setDraft(e.target.value)} /></label>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={save}>{say("marginSave")}</button>
          <label className={s.field}>{say("runs")}
            <select className={s.input} value={runs}
              onChange={(e) => setRuns(Number(e.target.value))}>
              {Array.from({ length: MAX_RUNS }, (_x, i) => i + 1).map((n) =>
                <option key={n} value={n}>{n}</option>)}
            </select></label>
        </div>
      </Card>
      {bad && <p className={s.warn} role="alert">{say("marginBad")}</p>}
      <ul className={own.list} aria-label={say("title")}>
        {f.runs.map((r) => (
          <RunCard key={r.date} r={r} day={day} why={why} />))}
      </ul>
      <Basis>{say("basis")}</Basis>
      <Explain f={f} pick={pick} onClose={() => setPick(null)} />
    </Page>
  );
}

function RunCard(p: { r: Run; day(iso: string): string;
  why(what: string, k: Pick): React.ReactNode }) {
  const { r } = p;
  const c = useDeskLite();
  const act = useDo();
  const say = useWords();
  const row = (label: string, v: React.ReactNode, k: Pick) => (
    <tr><th scope="row">{label}</th><td>{v}</td>
      <td>{p.why(label, k)}</td></tr>);
  const book = (): void => {
    act.book({ title: say("taskTitle", { date: p.day(r.date) }),
      assigneeId: financeOf(c, personFor(c.d, "hr")), dueDate: c.asOf,
      note: say("taskNote", { date: p.day(r.date) }) },
    { idea: IDEA, kind: "cash-book", ref: r.date }, say("toastBooked"));
  };
  return (
    <Card as="li" container>
      <SectionHeader title={say("date", { date: p.day(r.date) })}
        action={<StatusChip tone={r.state === "short" ? "attention"
          : "positive"}>{say(r.state === "short" ? "pillShort"
          : "pillOk")}</StatusChip>} />
      <div className={own.tableWrap}>
      <table className={own.table} aria-label={say("date",
        { date: p.day(r.date) })}>
        <tbody>
          {row(say("need"), <Money value={r.need} size="sm" />,
            { kind: "need", run: r.index })}
          {row(say("before"), <Money value={r.before} size="sm" />,
            { kind: "before", run: r.index })}
          {row(say("receipts"), <Money value={r.receiptsTotal}
            size="sm" />, { kind: "receipts", run: r.index })}
          {row(say("cover"), <Money value={r.cover} size="sm" />,
            { kind: "cover", run: r.index })}
        </tbody>
      </table>
      </div>
      {r.state === "short" && (
        <div role="status">
          <Card variant="tinted" tone="attention" container>
            <p>{say("alert", { date: p.day(r.date) })}</p>
            <p>{say("alertMore")}</p>
            {r.booked ? <p><StatusChip tone="info">{say("booked")}
              </StatusChip></p> : (
              <div className={own.actions}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={book}>{say("book")}</button>
              </div>)}
          </Card>
        </div>)}
    </Card>
  );
}
