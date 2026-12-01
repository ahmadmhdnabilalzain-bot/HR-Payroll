import {
  fils,
  recurNextRun,
  recurPostingDate,
  type RecurTemplate,
} from "@payroll/engine";
import { Suspense, useState } from "react";
import { Explainable } from "../../components/explain/Explain";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Page, useAcct } from "../../ledger/bits";
import { maySee } from "../../ledger/LedgerView";
import { useSay as useLedgerSay, whyWord } from "../../ledger/words";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import type { KitTone } from "../../ui/kit/tone";
import { Outside } from "../../shell/Outside";
import b from "../../ui/button.module.css";
import { Money } from "../../ui/Money";
import { Empty, Loading, PageFoot, PageHead } from "../../ui/templates";
import { useToast } from "../../ui/Toast";
import { useBooks, type BooksApi } from "../api";
import { NewRecurring } from "./NewRecurring";
import { planRuns } from "./run";
import { recurExplain, recurTotal } from "./explain";
import { recurDue, recurStates, whyNotRecurring, type RecurState }
  from "./rules";
import { useSay, whyKey, type Say } from "./words";
import s from "../../ledger/ledger.module.css";
import css from "./recurring-page.module.css";

const TONE: Record<RecurState["status"], KitTone> = {
  active: "positive", paused: "attention", ended: "neutral",
};

/** A button: the ledger's button class, the page's 44 px target. */
const action = (kind: string | undefined): string =>
  `${b.btn} ${kind ?? ""} ${css.action}`;

/** One template row: what it is, when it is next due, and what to do. */
function Template(p: { x: RecurState; books: BooksApi; say: Say;
  mayAct: boolean }) {
  const { x, books, say } = p;
  const t: RecurTemplate = x.template;
  const { lang } = useLocale();
  const acct = useAcct();
  const toast = useToast();
  const next = x.status === "ended" ? null
    : recurNextRun(t, books.api.today, x.ran);
  const dateText = next === null ? "" : formatDate(recurPostingDate(t, next),
    lang);
  const step = (kind: "recurring-pause" | "recurring-resume" |
    "recurring-end", done: Parameters<Say>[0]): void => {
    books.add({ kind, templateId: t.id });
    toast.show(say(done));
  };
  const may = (kind: "recurring-pause" | "recurring-resume" |
    "recurring-end"): boolean => p.mayAct && whyNotRecurring(books.log,
    { kind, templateId: t.id, by: books.api.me, on: books.api.today }) ===
    null;
  return (
    <li className={css.row}>
      <span className={css.main}>
        <strong className={css.name}>{t.name}</strong>
        <span className={css.note}>{say(`freq.${t.frequency}`)}.{" "}
          {t.dayRule === "last" ? say("day.last")
            : say("day.n", { n: t.dayRule })}.{" "}
          {t.end === null ? say("from", { start: t.start })
            : say("fromTo", { start: t.start, end: t.end })}</span>
        <span className={css.note}>{say("next")}: {next === null
          ? say("nextNone") : (
            <Explainable explanation={recurExplain(t, next, say, acct,
              dateText)}>
              {say("nextRow", { period: next, date: dateText })}
            </Explainable>)}</span>
        <span className={css.note}>{say("amount")}:{" "}
          <Money value={fils(recurTotal(t))} size="sm" tween={false} />
          {". "}{say("runs")}: {x.ran.size}</span>
      </span>
      <StatusChip tone={TONE[x.status]}>
        {say(`status.${x.status}`)}</StatusChip>
      <span className={css.acts}>
        {may("recurring-pause") && (
          <button type="button" className={action(b.secondary)}
            onClick={() => step("recurring-pause", "paused")}>
            {say("pause")}</button>)}
        {may("recurring-resume") && (
          <button type="button" className={action(b.secondary)}
            onClick={() => step("recurring-resume", "resumed")}>
            {say("resume")}</button>)}
        {may("recurring-end") && (
          <button type="button" className={action(b.quiet)}
            onClick={() => {
              if (window.confirm(say("confirmEnd"))) {
                step("recurring-end", "ended");
              }
            }}>{say("end")}</button>)}
      </span>
    </li>
  );
}

/** The templates, with one button for everything that is due. */
function List() {
  const books = useBooks();
  const say = useSay();
  const lsay = useLedgerSay();
  const toast = useToast();
  const { state } = useDemo();
  const { api, log } = books;
  const [notes, setNotes] = useState<string[]>([]);
  const states = recurStates(log);
  const due = states.flatMap((x) => recurDue(x, api.today).map((period) =>
    ({ x, period })));
  const mayAct = api.canAct && !state.readOnly;
  const run = (): void => {
    const plan = planRuns(log, api.s.ledgerLog, api.me, api.today);
    for (const r of plan.make) {
      api.log({ kind: "j-prepare", ...r.draft });
      books.add({ kind: "recurring-run", templateId: r.templateId,
        period: r.period, key: r.key });
    }
    setNotes(plan.refused.map((r) => {
      const k = "books" in r.from ? whyKey(r.from.books) : null;
      return say("refused", { period: `${r.name} ${r.period}`,
        why: "ledger" in r.from ? lsay(whyWord(r.from.ledger))
          : k === null ? r.from.books : say(k) });
    }));
    if (plan.make.length > 0) toast.show(say("ran",
      { n: plan.make.length }));
  };
  return (
    <Page>
      <PageHead title={say("title")} lede={say("lede")} />
      <div className={css.grid}>
        <Card as="section" labelledBy="recurring-title" pad="md"
          ariaLabel={say("title")} className={css.block}>
          <SectionHeader id="recurring-title" level={2}
            title={say("title")} />
          <div className={css.body}>
            {!mayAct && <p className={css.note}>{say("onlySeat")}</p>}
            <div className={css.acts}>
              {mayAct && (
                <a className={`${b.btn} ${b.secondary} ${css.action}`}
                  href={hrefOf("books", "recurring", "new")}>
                  {say("new")}</a>)}
              {mayAct && (
                <button type="button"
                  className={`${b.btn} ${b.primary} ${css.action}`}
                  disabled={due.length === 0} onClick={run}>
                  {say("runDue")}</button>)}
            </div>
            {due.length === 0 ? <Empty compact title={say("nothingDue")} />
              : <p className={css.note} role="status">{say("dueCount",
                { n: due.length })}</p>}
            {notes.map((n) => (<p key={n} className={s.alert}
              role="alert">{n}</p>))}
            {states.length === 0 ? <Empty compact title={say("none")} /> : (
              <ul className={css.list}>
                {states.map((x) => (
                  <Template key={x.template.id} x={x} books={books} say={say}
                    mayAct={mayAct} />))}
              </ul>)}
          </div>
        </Card>
      </div>
      <PageFoot />
    </Page>
  );
}

/** `#/books/recurring` and `#/books/recurring/new`. */
export function RecurringPage(p: { rest: string[] }) {
  const { state } = useDemo();
  const say = useSay();
  if (!maySee(state)) return <Outside />;
  return (
    <Suspense fallback={<Loading label={say("loading")} page />}>
      {p.rest[0] === "new" ? <NewRecurring /> : <List />}
    </Suspense>
  );
}
