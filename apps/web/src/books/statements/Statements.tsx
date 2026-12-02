import {
  fils,
  statementsBalance,
  statementsCash,
  statementsChecks,
  statementsIncome,
  statementsTrial,
} from "@payroll/engine";
import { sumExplain } from "../../components/explain/sum";
import { money } from "../../components/explain/types";
import { hrefOf } from "../../demo/route";
import { formatMonth } from "../../i18n/format";
import { abs } from "../../ledger/bits";
import { Money } from "../../ui/Money";
import { Card, SectionHeader } from "../../ui/kit";
import { ReportPage, type Cell } from "../../ui/templates";
import { world } from "../../payables/world";
import { balanceBuilt, cashBuilt, cellsOf, incomeBuilt, type Built }
  from "./build";
import { PeriodControls, TabLinks, type Tab } from "./Controls";
import { Recorded } from "./Recorded";
import { useStatementsData, type StatementsData }
  from "./useStatements";
import { useSay, type Say } from "./words";
import s from "./statements.module.css";

const blank = (v: bigint | null): Cell =>
  v === null || v === 0n ? "" : { fils: fils(v) };

function Checks(p: { d: StatementsData; say: Say }) {
  const c = statementsChecks(p.d.journals, p.d.ctx.facts, p.d.period);
  const { say } = p;
  const rows: [boolean, "trial" | "balance" | "cash"][] = [
    [c.trialBalanced, "trial"], [c.balanceTies, "balance"],
    [c.cashTies, "cash"]];
  return (
    <Card as="section" labelledBy="st-checks" pad="md">
      <SectionHeader id="st-checks" title={say("check.title")} />
      <p className={s.note}>{c.ok ? say("check.ok") : ""}</p>
      <ul className={s.checks}>
        {rows.map(([ok, k]) => (
          <li key={k}>{say(`check.${k}.${ok ? "ok" : "bad"}` as
            "check.trial.ok")}</li>))}
      </ul>
    </Card>
  );
}

function Suppliers(p: { d: StatementsData; say: Say }) {
  const { say, d } = p;
  const list = world(d.books.api.s.payables).suppliers;
  return (
    <Card as="section" labelledBy="st-sup" pad="md">
      <SectionHeader id="st-sup" title={say("sup.list")} />
      <p className={s.note}>{say("sup.listNote")}</p>
      {list.length === 0 ? <p className={s.note}>{say("sup.noneAny")}</p> : (
        <ul className={s.list}>
          {list.map((x) => (
            <li key={x.id}><a className={s.link}
              href={hrefOf("books", "statements", "supplier", x.id)}>
              {d.ctx.lang === "ar" ? x.nameAr : x.name}</a></li>))}
        </ul>)}
    </Card>
  );
}

/** The trial balance to the month's end, from the engine's builder. */
function trialPage(d: StatementsData, say: Say) {
  const tb = statementsTrial(d.journals, d.ctx.facts, d.period);
  const rows: Cell[][] = tb.rows.map((r) => [r.accountCode === null
    ? r.name : d.ctx.acct(r.accountCode), blank(r.debit), blank(r.credit),
  r.closing === null ? "" : { fils: fils(abs(r.closing)) },
  r.closing === null || r.closing === 0n ? "" : say(r.closing > 0n
    ? "side.debit" : "side.credit")]);
  const debit = tb.totals.debit ?? 0n;
  const why = sumExplain({ id: `books-statements:trial:${d.period}`,
    title: say("trial.title"), subject: formatMonth(d.period, d.ctx.lang),
    summary: say("trial.note"), resultLabel: say("col.debit"),
    parts: tb.rows.map((r) => ({ text: r.accountCode === null ? r.name
      : d.ctx.acct(r.accountCode), value: money(fils(r.debit ?? 0n)) })),
    scope: say("ex.scope"), notComputed: [say("ex.notComputed")] });
  return { rows, why, debit, tb };
}

/** One of the four statements, with its controls, checks and links. */
export function Statements(p: { tab: Tab }) {
  const d = useStatementsData();
  const say = useSay();
  const { ctx } = d;
  const empty = d.journals.length === 0;
  const month = formatMonth(d.period, ctx.lang);
  const out = (o: Parameters<StatementsData["record"]>[1]) =>
    d.record(p.tab, o, null);
  const controls = empty ? undefined : (
    <>
      <TabLinks tab={p.tab} />
      <PeriodControls d={d} compare={p.tab !== "trial"} />
    </>);
  const period = say("prepared", { month });
  const csvName = `statements-${p.tab}-${d.period}.csv`;
  let page;
  if (p.tab === "trial") {
    const t = trialPage(d, say);
    page = (
      <ReportPage title={say("trial.title")} period={period}
        meta={controls} csvName={csvName}
        figure={{ label: say("col.debit"), explanation: t.why,
          value: <Money value={fils(t.debit)} size="lg" tween={false} /> }}
        columns={[{ label: say("col.account") },
          { label: say("col.debit"), end: true, money: true },
          { label: say("col.credit"), end: true, money: true },
          { label: say("col.balance"), end: true, money: true },
          { label: say("col.side") }]}
        rows={t.rows}
        {...(empty ? {} : { total: [say("col.total"),
          blank(t.tb.totals.debit), blank(t.tb.totals.credit), "", ""] })}
        note={empty ? say("none") : say("trial.note")}
        rowHref={(r) => {
          const code = t.tb.rows[r]?.accountCode;
          return code == null ? undefined
            : hrefOf("books", "statements", "account", code);
        }} />);
  } else {
    const comp = d.comparative;
    const built: Built | null = empty ? null : p.tab === "income"
      ? incomeBuilt(ctx, statementsIncome(d.journals, ctx.facts, d.period,
        comp)) : p.tab === "balance"
        ? balanceBuilt(ctx, statementsBalance(d.journals, ctx.facts,
          d.period, comp))
        : cashBuilt(ctx, statementsCash(d.journals, ctx.facts, d.period,
          comp));
    const cols = [{ label: say("col.account") },
      { label: say("col.amount"), end: true, money: true },
      ...(comp ? [{ label: say("col.prior"), end: true, money: true },
        { label: say("col.change"), end: true, money: true }] : [])];
    const lines = built?.lines ?? [];
    const fig = built?.figure;
    page = (
      <ReportPage title={say(`${p.tab}.title` as "income.title")}
        period={period} meta={controls} csvName={csvName}
        {...(fig === undefined ? {} : { figure: { label: fig.label,
          explanation: fig.why, value: <Money value={fils(fig.amount ?? 0n)}
            size="lg" tween={false} /> } })}
        columns={cols}
        rows={lines.map((l) => cellsOf(l, comp))}
        {...(built === null ? {} : { total: cellsOf(built.total, comp) })}
        explain={(r, c) => c !== 1 ? undefined : r === lines.length
          ? built?.total.why : lines[r]?.why}
        rowHref={(r) => {
          const code = lines[r]?.code;
          return code === undefined ? undefined
            : hrefOf("books", "statements", "account", code);
        }}
        note={empty ? say("none") : `${say(`${p.tab}.note` as
          "income.note")} ${comp ? say("compare.rule") : ""}`.trim()} />);
  }
  return (
    <>
      <Recorded onOutput={out}>{page}</Recorded>
      {!empty && (
        <div className={s.below}>
          <Checks d={d} say={say} />
          <Suppliers d={d} say={say} />
        </div>)}
    </>
  );
}
