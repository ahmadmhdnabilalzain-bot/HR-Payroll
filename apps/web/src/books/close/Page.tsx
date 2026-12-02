import {
  CLOSE_STEPS,
  closeOpeningTrial,
  fils,
  type CloseStepId,
  type PeriodStatus,
} from "@payroll/engine";
import { Suspense, useState } from "react";
import { Explainable, ExplainLink } from "../../components/explain/Explain";
import { count, money } from "../../components/explain/types";
import { hrefOf } from "../../demo/route";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { trialOf } from "../../ledger/derive";
import {
  CLOSED_BEFORE,
  LISTED_PERIODS,
  statusesOf,
  waitingAsks,
} from "../../ledger/periods";
import { maySee } from "../../ledger/LedgerView";
import { seatOfSession } from "../../payrun/flow/model";
import { Card, SectionHeader, StatTile, StatusChip } from "../../ui/kit";
import { TrendingDown, TrendingUp, Wallet } from "../../ui/kit/icons";
import { useDemo } from "../../demo/state";
import { Outside } from "../../shell/Outside";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { Loading, PageFoot, PageHead } from "../../ui/templates";
import tpl from "../../ui/templates/templates.module.css";
import { useToast } from "../../ui/Toast";
import { useBooks, type BooksApi } from "../api";
import { evidenceOf, explainStep, factsOf } from "./facts";
import {
  checklistOf,
  closingLines,
  nextPeriod,
  rollOf,
} from "./model";
import { historyOf, whyNotClose } from "./rules";
import { useSay, whyWord, type Say, type WordKey } from "./words";
import g from "./close-page.module.css";

const monthName = (p: string, lang: "en" | "ar"): string =>
  formatDate(`${p}-01`, lang).replace(/^\d+\s/, "");

const nameOf = (bk: BooksApi, id: string): string =>
  bk.api.d.employee(id).name.en;

const TONE = {
  done: "positive", waiting: "neutral", blocked: "attention",
} as const;

/** `#/books/close`: the months and where each one stands. */
function List(p: { say: Say }) {
  const bk = useBooks();
  const { lang } = useLocale();
  const { say } = p;
  const status = statusesOf(bk.api.s.ledgerLog);
  return (
    <div className={tpl.page}>
      <PageHead title={say("title")} lede={say("lede")}
        crumbs={[{ label: say("crumb"), href: hrefOf("books", "close") }]} />
      <div className={g.grid}>
        <Card as="section" labelledBy="close-months" pad="md" container
          ariaLabel={say("months")}>
          <SectionHeader id="close-months" title={say("months")} />
          <ul className={g.rows}>
            {LISTED_PERIODS.map((m) => {
              const before = m < CLOSED_BEFORE;
              const c = checklistOf(bk.log, m);
              const done = c.steps.filter((x) => x.tick !== null).length;
              return (
                <li key={m} className={g.row}>
                  <span className={g.main}>
                    <a className={g.link}
                      href={hrefOf("books", "close", m)}>
                      {monthName(m, lang)}</a>
                    <span className={g.note}>{before ? say("month.before")
                      : say("month.progress", { done, all: c.steps.length })}
                    </span>
                  </span>
                  <StatusChip tone={status(m) === "closed" ? "positive"
                    : "attention"}>
                    {say(`status.${status(m)}` as WordKey)}</StatusChip>
                </li>);
            })}
          </ul>
        </Card>
      </div>
      <PageFoot />
    </div>
  );
}

/** The balances that carry into the next month, and the result. */
function Carry(p: { bk: BooksApi; period: string; say: Say }) {
  const { bk, period, say } = p;
  const { lang } = useLocale();
  const js = bk.api.ledger.journals;
  const lines = closingLines(js, period, (x) =>
    trialOf(x, bk.api.mode, true));
  const roll = rollOf(period, lines);
  const trial = closeOpeningTrial(roll);
  const month = monthName(nextPeriod(period), lang);
  const carried = roll.opening.reduce((n, l) => n + l.balance, 0n);
  const explain = {
    id: `close:${period}:carry`, title: say("carry.xTitle"),
    subject: monthName(period, lang), summary: say("carry.xSummary"),
    result: { label: say("carry.result"),
      value: money(fils(roll.resultCarry)) },
    inputs: [{ label: say("carry.xBalance"), value: money(fils(carried)),
      from: say("x.from.ledger") }],
    rules: [{ text: say("carry.lede", { month }), status: "convention" as
      const, statusLabel: null, citation: null }],
    steps: [{ text: say("carry.xBalance"), value: money(fils(carried)),
      op: "add" as const },
    { text: say("carry.xLess"), value: money(fils(roll.resultCarry)),
      op: "less" as const },
    { text: say("carry.reset", { n: roll.reset.length }),
      value: count(roll.reset.length, String(roll.reset.length)) }],
    notComputed: [say("x.not")], scope: say("x.scope") };
  return (
    <Card as="section" labelledBy="close-carry" pad="md" container
      ariaLabel={say("carry.title", { month })}>
      <SectionHeader id="close-carry" title={say("carry.title", { month })} />
      <p className={g.note}>{say("carry.lede", { month })}</p>
      {lines.length === 0 ? <p className={g.note}>{say("carry.none")}</p>
        : (
          <div className={g.tiles}>
            <StatTile icon={Wallet}
              label={say("carry.result")} value={
                <Explainable explanation={explain}>
                  <Money value={fils(roll.resultCarry)} tween={false} />
                </Explainable>} />
            <StatTile flat icon={TrendingUp}
              label={say("carry.debits")} value={
                <Money value={fils(trial.debit)} tween={false} />} />
            <StatTile flat icon={TrendingDown}
              label={say("carry.credits")} value={
                <Money value={fils(trial.credit)} tween={false} />} />
          </div>)}
      {lines.length > 0 && (
        <p className={g.note} role={roll.closingBalanced ? undefined
          : "alert"}>{roll.closingBalanced && trial.balanced
          ? say("carry.ok") : say("carry.bad")} {say("carry.reset",
          { n: roll.reset.length })}</p>)}
    </Card>
  );
}

/** One month's checklist, its carry, and the ask and reopen forms. */
function Detail(p: { period: string; say: Say }) {
  const { period, say } = p;
  const bk = useBooks();
  const { api, log } = bk;
  const { lang } = useLocale();
  const toast = useToast();
  const { state } = useDemo();
  const [form, setForm] = useState<"ask" | "reopen" | null>(null);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const ledgerLog = api.s.ledgerLog;
  const status: PeriodStatus = statusesOf(ledgerLog)(period);
  const before = period < CLOSED_BEFORE;
  const facts = factsOf(api, log, period);
  const evidence = evidenceOf(facts);
  const list = checklistOf(log, period, evidence);
  const ctx = { evidence, ledgerLog };
  const seat = seatOfSession(state);
  const month = monthName(period, lang);
  const draft = <E extends { kind: string }>(e: E) =>
    ({ ...e, by: api.me, on: api.today }) as never;
  const waiting = waitingAsks(ledgerLog).find((x) => x.period === period);
  const mayTick = (owner: string) => api.canAct && !before &&
    status !== "closed" && (seat === owner || state.role === "gm");
  const to = status === "open" ? "soft-closed" : "closed";
  const snapshot = list.steps.flatMap((x) => x.tick === null ? []
    : [{ step: x.id, by: x.tick.by, on: x.tick.on }]);
  const blocked = list.steps.filter((x) => x.status === "blocked").length;
  const askWhy = whyNotClose(log, draft({ kind: "close-ask", period, to,
    reason, snapshot, blocked }), ctx);
  const reopenWhy = whyNotClose(log, draft({ kind: "close-reopen", period,
    reason }), ctx);
  const tick = (id: CloseStepId, done: boolean) => {
    bk.add({ kind: "close-step", period, step: id, done });
  };
  const send = (kind: "ask" | "reopen") => {
    if (kind === "ask") {
      api.log({ kind: "period-ask", period, to, reason,
        posted: api.posted() });
      bk.add({ kind: "close-ask", period, to, reason, snapshot, blocked });
      toast.show(say("ask.sent"));
    } else {
      api.log({ kind: "period-ask", period, to: "open", reason,
        posted: api.posted() });
      bk.add({ kind: "close-reopen", period, reason });
      toast.show(say("reopen.sent"));
    }
    setForm(null);
    setReason("");
  };
  const history = historyOf(log, period);
  return (
    <div className={tpl.page}>
      <PageHead title={say("title") + ": " + month} lede={say("lede")}
        badge={<StatusChip tone={status === "closed" ? "positive"
          : "attention"}>
          {say(`status.${status}` as WordKey)}</StatusChip>}
        crumbs={[{ label: say("title"),
          href: hrefOf("books", "close") }]} />
      <div className={g.grid}>
        {before ? (
          <Card pad="md" variant="flat" informational>
            <p className={g.note}>{say("month.before")}</p>
          </Card>
        ) : (
          <Card as="section" labelledBy="close-steps" pad="md" container
            ariaLabel={say("col.step")}>
            <h2 id="close-steps" className={g.srOnly}>{say("col.step")}</h2>
            <ol className={g.rows}>
              {list.steps.map((row) => {
                const fact = facts[row.id];
                const def = CLOSE_STEPS.find((d) => d.id === row.id);
                const why = whyNotClose(log, draft({ kind: "close-step",
                  period, step: row.id, done: row.tick === null }), ctx);
                const can = mayTick(row.owner);
                const explain = explainStep({ say, period, month, row, fact,
                  who: row.tick === null ? "" : nameOf(bk, row.tick.by),
                  when: row.tick === null ? "" : formatDate(row.tick.on,
                    lang),
                  deps: (def?.needs.length ?? 0) === 0 ? "" : say("after", {
                    steps: (def?.needs ?? []).map((n) =>
                      say(`step.${n}` as WordKey)).join(", ") }) });
                return (
                  <li key={row.id} className={g.row}>
                    <span className={g.main}>
                      <span className={g.name}>
                        {say(`step.${row.id}` as WordKey)}</span>
                      <span className={g.note}>{say("owner.is", {
                        owner: say(`owner.${row.owner}` as WordKey) })}.{" "}
                      {say(fact.key, fact.vars)}</span>
                      {row.tick !== null && (
                        <span className={g.note}>{say("ticked", {
                          name: nameOf(bk, row.tick.by),
                          date: formatDate(row.tick.on, lang) })}</span>)}
                      <span className={g.acts}>
                        <ExplainLink explanation={explain}>
                          {say("x.open")}
                        </ExplainLink>
                        {fact.links.map((l) => (
                          <a key={l.href} className={g.link}
                            href={l.href}>{say(l.label)}</a>))}
                      </span>
                      {can && why !== null && row.tick === null && (
                        <span className={g.note}>{say(whyWord(why))}</span>)}
                    </span>
                    <span className={g.acts}>
                      <StatusChip tone={TONE[row.status]}>
                        {say(`state.${row.status}` as WordKey)}</StatusChip>
                      {can && (row.tick === null
                        ? <button type="button" disabled={why !== null}
                          className={`${b.btn} ${b.secondary}`}
                          onClick={() => tick(row.id, true)}>
                          {say("tick")}</button>
                        : <button type="button" disabled={why !== null}
                          className={`${b.btn} ${b.quiet}`}
                          onClick={() => tick(row.id, false)}>
                          {say("untick")}</button>)}
                    </span>
                  </li>);
              })}
            </ol>
            {!api.canAct && <p className={g.note}>{say("readOnly")}</p>}
          </Card>)}
        {!before && <Carry bk={bk} period={period} say={say} />}
        {!before && (
          <Card as="section" labelledBy="close-ask" pad="md" container
            ariaLabel={say("ask.title")}>
            <SectionHeader id="close-ask" title={say("ask.title")} />
            {status === "closed" && <p className={g.note}>
              {say("ask.final")}</p>}
            {status === "open" && <p className={g.note}>
              {say("ask.soft.first")}</p>}
            {waiting !== undefined && (
              <p className={g.note}>{say("ask.waiting", { reason:
                waiting.reason, name: nameOf(bk, waiting.by) })}{" "}
              <a className={g.link} href={hrefOf("ledger", "periods")}>
                {say("ask.decide")}</a></p>)}
            {api.canAct && waiting === undefined && status !== "closed" &&
              form === null && (
              <div className={g.acts}>
                <button type="button" className={`${b.btn} ${b.primary}`}
                  onClick={() => setForm("ask")}>
                  {say(status === "open" ? "ask.soft" : "ask.hard")}
                </button>
                {status === "soft-closed" && (
                  <button type="button"
                    className={`${b.btn} ${b.secondary}`}
                    onClick={() => setForm("reopen")}>
                    {say("reopen.title")}</button>)}
              </div>)}
            {form !== null && (
              <div className={g.field}>
                <label htmlFor="close-reason">{say("ask.reason")}</label>
                <textarea id="close-reason" className={g.area} value={reason}
                  onChange={(e) => setReason(e.target.value)} />
                <div className={g.acts}>
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    disabled={(form === "ask" ? askWhy : reopenWhy) !== null}
                    onClick={() => send(form)}>
                    {say(form === "ask" ? "ask.send" : "reopen.send")}
                  </button>
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => { setForm(null); setReason(""); }}>
                    {say("cancel")}</button>
                </div>
                {(form === "ask" ? askWhy : reopenWhy) !== null && (
                  <p className={g.alert} role="alert">{say(whyWord(
                    (form === "ask" ? askWhy : reopenWhy) ?? ""))}</p>)}
              </div>)}
          </Card>)}
        <Card as="section" labelledBy="close-history" pad="md" container
          ariaLabel={say("history")}>
          <SectionHeader id="close-history" title={say("history")} />
          {history.length === 0 ? <p className={g.note}>
            {say("history.none")}</p> : (
            <ul className={g.rows}>
              {history.map((e) => (
                <li key={e.seq} className={g.row}>
                  <span className={g.main}>
                    <span className={g.name}>{e.kind === "close-ask"
                      ? say("h.ask", { name: nameOf(bk, e.by),
                        to: say(`status.${e.to}` as WordKey),
                        date: formatDate(e.on, lang), reason: e.reason })
                      : e.kind === "close-reopen"
                        ? say("h.reopen", { name: nameOf(bk, e.by),
                          date: formatDate(e.on, lang), reason: e.reason })
                        : say("h.note", { name: nameOf(bk, e.by),
                          date: formatDate(e.on, lang),
                          text: e.kind === "close-note" ? e.text : "" })}
                    </span>
                    {e.kind === "close-ask" && (
                      <span className={g.note}>{say("h.snapshot", {
                        n: e.snapshot.length, all: CLOSE_STEPS.length })}
                      </span>)}
                  </span>
                </li>))}
            </ul>)}
          {api.canAct && !before && (
            <div className={g.field}>
              <label htmlFor="close-note">{say("note.label")}</label>
              <textarea id="close-note" className={g.area} value={note}
                onChange={(e) => setNote(e.target.value)} />
              <div className={g.acts}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  disabled={note.trim() === ""}
                  onClick={() => {
                    bk.add({ kind: "close-note", period, text: note });
                    setNote("");
                  }}>{say("note.send")}</button>
              </div>
            </div>)}
        </Card>
      </div>
      <PageFoot />
    </div>
  );
}

function Routed(p: { rest: string[] }) {
  const say = useSay();
  const [period] = p.rest;
  return period !== undefined && /^\d{4}-\d{2}$/.test(period)
    ? <Detail period={period} say={say} /> : <List say={say} />;
}

/** `#/books/close` and `#/books/close/<period>`. */
export function ClosePage(p: { rest: string[] }) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={say("loading")} page />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}
