import { useMemo, useState, type ReactNode } from "react";
import { Explainable } from "../../components/explain";
import type { BudgetStatus, PositionCost } from "../../demo/data/hiring-types";
import { nextAskId } from "../../demo/hiring-state";
import { hrefOf } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import type { T } from "../../i18n/t";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { Card, StatTile } from "../../ui/kit";
import {
  FileText,
  HandCoins,
  Landmark,
  Wallet,
} from "../../ui/kit/icons";
import { useToast } from "../../ui/Toast";
import type { PdfDoc } from "../../pdf";
import {
  FilterList,
  KeyValues,
  RecordTabs,
  Sheet,
  type StatusTone,
} from "../../ui/templates";
import { Dot } from "../moves/Dot";
import { Picker } from "../Picker";
import { BudgetMeter, MeterKey } from "./Meter";
import type { Tone } from "../moves/view";
import { useActor } from "../moves/view";
import { Outside } from "../../shell/Outside";
import {
  asksNow,
  budgetRows,
  freePositions,
  requestHref,
  requestsNow,
  rowAfterAsk,
  type BudgetRow,
} from "./model";
import h from "./hiring.module.css";

export const BUDGET_TONE: Record<BudgetStatus, Tone> = { budgeted: "neutral",
  open: "info", "in-hiring": "info", filled: "neutral" };
const PILL: Record<BudgetStatus, StatusTone> = { budgeted: "neutral",
  open: "warn", "in-hiring": "warn", filled: "neutral" };

const signWord = (r: BudgetRow, t: T): string => r.pending !== null
  ? t("swHiring.budSignChange") : r.budgetState === "waiting"
    ? t("swHiring.budSignWaiting") : t("swHiring.budSignDone");

const budgetHref = (id: string): string =>
  hrefOf("people", "hiring", "budget", id);

/** P20, renamed: positions management has budgeted, with spend. */
export function BudgetList() {
  const { data, state } = useDemo();
  const { t } = useLocale();
  const rows = budgetRows(data, state);
  const [dept, setDept] = useState("all");
  const [adding, setAdding] = useState(false);
  const shown = rows.filter((r) => dept === "all" || r.departmentId === dept);
  const tot = data.hiring.totals(shown);
  const ex = data.hiring.explain;
  const line = (f: (r: BudgetRow) => bigint) => shown.map((r) => ({
    title: `${r.title}, ${r.departmentText}`,
    value: f(r) as BudgetRow["left"] }));
  const depts = data.hiring.departments().filter((d) =>
    rows.some((r) => r.departmentId === d.id));
  const st = (id: BudgetStatus) => ({ id, label:
    data.hiring.budgetStatusText[id], match: (r: BudgetRow) =>
    r.status === id });
  return (
    <>
      <FilterList title={t("swHiring.budTitle")} rows={shown}
        lede={t("swHiring.budLede")}
        rowKey={(r) => r.id}
        rowHref={(r) => budgetHref(r.id)}
        searchText={(r) => `${r.title} ${r.departmentText} ${r.ownerName}`}
        filters={(
          <Picker label={t("swHiring.gDepartment")} value={dept}
            onChange={setDept}
            options={[{ value: "all",
              label: t("swHiring.budAllDepartments") },
              ...depts.map((d) => ({ value: d.id, label: d.text }))]} />
        )}
        summary={[]}
        meta={(
          <div className={h.stack}>
          <div className={h.tiles} role="group"
            aria-label={t("swHiring.budFiguresLabel")}>
            <StatTile icon={Wallet} label={t("swHiring.budFirstYearBudget")}
              value={(
                <Explainable explanation={ex.total(
                  t("swHiring.budFirstYearBudget"),
                  line((r) => r.cost.firstYear))}>
                  <Money value={tot.firstYear} size="md" tween={false} />
                </Explainable>)} />
            <StatTile icon={HandCoins} label={t("swHiring.budCommitted")}
              value={(
                <Explainable explanation={ex.total(
                  t("swHiring.budCommitted"),
                  line((r) => r.committed?.amount ?? 0n))}>
                  <Money value={tot.committed} size="md" tween={false} />
                </Explainable>)} />
            <StatTile icon={FileText} label={t("swHiring.budOffered")}
              value={(
                <Explainable explanation={ex.total(
                  t("swHiring.budOffered"),
                  line((r) => r.offered?.amount ?? 0n))}>
                  <Money value={tot.offered} size="md" tween={false} />
                </Explainable>)} />
            <StatTile icon={Landmark} label={t("swHiring.budLeft")}
              value={(
                <Explainable explanation={ex.total(
                  t("swHiring.budLeft"),
                  line((r) => r.left))}>
                  <Money value={tot.left} size="md" tween={false} />
                </Explainable>)} />
          </div>
          <Card pad="md">
            <div className={h.stack}>
              <div className={h.meterBlock}>
                <BudgetMeter size="md" label={t("swHiring.budAllShown")}
                  firstYear={tot.firstYear} committed={tot.committed}
                  offered={tot.offered} />
                <MeterKey />
              </div>
              <details className={h.basis}>
                <summary>{t("swHiring.budBasis")}</summary>
                <p className={h.quiet}>{data.hiring.budgetBasis}</p>
              </details>
            </div>
          </Card>
          </div>
        )}
        segments={[{ id: "all", label: t("swHiring.gAll"),
          match: () => true },
          st("budgeted"), st("open"), st("in-hiring"), st("filled")]}
        columns={[
          { key: "p", label: t("swHiring.gPosition"), render: (r) => r.title },
          { key: "d", label: t("swHiring.gDepartment"),
            render: (r) => r.departmentText },
          { key: "o", label: t("swHiring.budColOwner"),
            render: (r) => r.ownerName },
          { key: "s", label: t("swHiring.gStatus"), render: (r) => (
            <Dot tone={BUDGET_TONE[r.status]}>
              {data.hiring.budgetStatusText[r.status]}</Dot>
          ) },
          { key: "g", label: t("swHiring.budColSignOff"),
            render: (r) => signWord(r, t) },
          { key: "y", label: t("swHiring.gFirstYear"), end: true,
            render: (r) => (
            <Money value={r.cost.firstYear} size="sm" tween={false} />
          ) },
          { key: "l", label: t("swHiring.budLeft"), end: true, render: (r) => (
            <Money value={r.left} size="sm" tween={false} />
          ) },
          { key: "m", label: t("swHiring.budColSpend"), render: (r) => (
            <span className={h.meterCell}><BudgetMeter
              label={r.title} firstYear={r.cost.firstYear}
              committed={(r.committed?.amount ?? 0n) as BudgetRow["left"]}
              offered={(r.offered?.amount ?? 0n) as BudgetRow["left"]} />
            </span>
          ) }]}
        actions={state.role === "gm" ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => setAdding(true)}>
            {t("swHiring.budAddPosition")}</button>
        ) : undefined}
        pdf={(list): PdfDoc => {
          const sum = data.hiring.totals(list);
          return { kind: "report", title: t("swHiring.budTitle"),
            landscape: true, subtitle: t("swHiring.budLede"),
            sections: [{ kvs: [[t("swHiring.budFirstYearBudget"),
              { fils: sum.firstYear }],
              [t("swHiring.budCommitted"), { fils: sum.committed }],
              [t("swHiring.budOffered"), { fils: sum.offered }],
              [t("swHiring.budLeft"), { fils: sum.left }]],
            paragraphs: [data.hiring.budgetBasis] },
            { table: { columns: [t("swHiring.gPosition"),
              t("swHiring.gDepartment"), t("swHiring.budColOwner"),
              t("swHiring.gStatus"), t("swHiring.gFirstYear"),
              t("swHiring.budLeft")], rows: list.map((r) => [r.title,
              r.departmentText, r.ownerName,
              data.hiring.budgetStatusText[r.status],
              { fils: r.cost.firstYear }, { fils: r.left }]),
            total: [t("swHiring.budTotal"), "", "", "",
              { fils: sum.firstYear },
              { fils: sum.left }] } }] };
        }}
        empty={t("swHiring.budEmpty")} />
      <AddPosition open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

/** The engine's month and year for a budget, as two small tables. */
export function CostTables(p: { cost: PositionCost; title: string }) {
  const c = p.cost;
  const { t } = useLocale();
  return (
    <div className={h.stack}>
      <Card pad="none">
      <div className={h.tableWrap} tabIndex={0} role="region"
        aria-label={t("swHiring.gMonthFull")}>
        <table className={h.table}>
          <caption>{t("swHiring.budMonthCaption",
            { title: p.title, grade: c.grade })}</caption>
          <thead><tr><th scope="col">{t("swHiring.budPartOfPay")}</th>
            <th scope="col" data-end="true">
            {t("swHiring.budAMonth")}</th></tr></thead>
          <tbody>
            {c.parts.map((x) => (
              <tr key={x.code}><th scope="row">{x.label}</th>
                <td data-end="true"><Money value={x.monthly} size="sm"
                  tween={false} /></td></tr>
            ))}
            <tr className={h.total}><th scope="row">
              {t("swHiring.gGrossPay")}</th>
              <td data-end="true"><Money value={c.monthly} size="sm"
                tween={false} /></td></tr>
          </tbody>
        </table>
      </div>
      </Card>
      <Card pad="none">
      <div className={h.tableWrap} tabIndex={0} role="region"
        aria-label={t("swHiring.budYearRegion")}>
        <table className={h.table}>
          <caption>{t("swHiring.budYearCaption",
            { start: c.startText })}</caption>
          <thead><tr><th scope="col">{t("swHiring.budMonth")}</th>
            <th scope="col" data-end="true">
            {t("swHiring.gGrossPay")}</th></tr></thead>
          <tbody>
            {c.months.map((m) => (
              <tr key={m.month}>
                <th scope="row">{m.part ? t("swHiring.budPartMonth",
                  { label: m.label }) : m.label}</th>
                <td data-end="true"><Money value={m.gross} size="sm"
                  tween={false} /></td></tr>
            ))}
            <tr className={h.total}><th scope="row">
              {t("swHiring.gFirstYear")}</th>
              <td data-end="true"><Money value={c.firstYear} size="sm"
                tween={false} /></td></tr>
          </tbody>
        </table>
      </div>
      </Card>
    </div>
  );
}

/** One budgeted position: its figures, spend and sign-offs. */
export function BudgetRecord(p: { id: string }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const rows = budgetRows(data, state);
  const r = rows.find((x) => x.id === p.id);
  const [asking, setAsking] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  if (r === undefined) return <Outside missing />;
  const reqs = requestsNow(data, state);
  const ex = data.hiring.explain;
  const free = freePositions(rows, reqs).some((x) => x.id === r.id);
  const ask = r.pending;
  const mineAsk = ask !== null && ask.by === actor.id &&
    state.budgetAsks.some((x) => x.id === ask.id);
  const decidedHere = asksNow(data, state).filter((a) =>
    a.budgetId === r.id && a.decision !== null && a.decision.by ===
    actor.id && state.budgetDecisions[a.id] !== undefined &&
    a.kind === "change").at(-1);
  const decide = (verdict: "signed-off" | "declined", why: string): void => {
    if (ask === null) return;
    dispatch({ type: "budget-decide", decision: { askId: ask.id, verdict,
      note: why, by: actor.id, role: actor.role, on: actor.on } });
    toast.show(t(verdict === "signed-off" ? "swHiring.budToastSigned"
      : "swHiring.budToastDeclined", { title: r.title }), () =>
      dispatch({ type: "budget-undecide", askId: ask.id }));
  };
  const req = reqs.find((x) => x.id === r.requestId);
  const history = [
    ...(r.signedOff === null ? [] : [{ when: r.signedOff.on.display,
      what: t("swHiring.budHistSigned", { name: r.signedOff.name }) }]),
    ...asksNow(data, state).filter((a) => a.budgetId === r.id)
      .flatMap((a) => [{ when: a.onText,
        what: t("swHiring.budHistAsked", { name: a.byName,
          to: data.hiring.stepText(a.grade, a.steps).toLowerCase() }) },
      ...(a.decision === null ? [] : [{
        when: data.hiring.dateText(a.decision.on),
        what: t(a.decision.verdict === "signed-off"
          ? "swHiring.budHistSignedChange"
          : "swHiring.budHistDeclinedChange", { name: data.people
          .person(a.decision.by)?.name.en ?? "" }) }])])];
  const nextText: string | undefined = ask !== null
    ? t("swHiring.budNextAsked", { name: ask.byName, on: ask.onText,
      to: data.hiring.stepText(ask.grade, ask.steps).toLowerCase() })
    : r.budgetState === "waiting" ? t("swHiring.budNextWaiting")
      : undefined;
  const staff = state.role === "hr" || state.role === "gm";
  const hasActs = (state.role === "gm" && ask !== null) ||
    (staff && ask === null) || mineAsk || free;
  const actions = (
    <div className={h.actions}>
      {state.role === "gm" && ask !== null && (
        <>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={() => decide("signed-off", "")}>
            {t("swHiring.budBtnSignChange")}</button>
          <button type="button" className={`${b.btn} ${b.secondary}`}
            onClick={() => setDeclining(true)}>
            {t("swHiring.gDecline")}</button>
        </>
      )}
      {state.role === "gm" && ask === null && decidedHere !== undefined && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch(decidedHere.by === actor.id &&
            state.budgetAsks.some((x) => x.id === decidedHere.id)
            ? { type: "budget-ask-undo", id: decidedHere.id }
            : { type: "budget-undecide", askId: decidedHere.id })}>
          {t("swHiring.gUndo")}</button>
      )}
      {(state.role === "hr" || state.role === "gm") && ask === null && (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => setAsking(true)}>{t(state.role === "gm"
            ? "swHiring.budBtnChange" : "swHiring.budBtnAsk")}</button>
      )}
      {mineAsk && (
        <button type="button" className={`${b.btn} ${b.quiet}`}
          onClick={() => dispatch({ type: "budget-ask-undo",
            id: ask.id })}>
            {t("swHiring.budBtnTakeBack")}</button>
      )}
      {free && (
        <a className={`${b.btn} ${b.secondary}`} href={hrefOf("people",
          "hiring", "requests", "new", r.id)}>
          {t("swHiring.gRequestHire")}</a>
      )}
    </div>
  );
  return (
    <>
      <RecordTabs title={r.title}
        lede={`${r.departmentText}, ${r.locationText}`}
        back={{ label: t("swHiring.budTitle"),
          href: hrefOf("people", "hiring", "budget") }}
        status={{ word: data.hiring.budgetStatusText[r.status],
          tone: PILL[r.status] }}
        stats={ask !== null ? askStats(r, rowAfterAsk(data, r, ask), t) : [
          { label: t("swHiring.gMonthFull"), value: (
            <Explainable explanation={ex.monthly(r.id, r.title, r.cost)}>
              <Money value={r.cost.monthly} tween={false} />
            </Explainable>) },
          { label: t("swHiring.budFirstYearBudget"), value: (
            <Explainable explanation={ex.firstYear(r.id, r.title, r.cost)}>
              <Money value={r.cost.firstYear} tween={false} />
            </Explainable>) },
          { label: t("swHiring.budLeft"), value: (
            <Explainable explanation={ex.left(r.id, r.title, {
              firstYear: r.cost.firstYear, committed: r.committed,
              offered: r.offered })}>
              <Money value={r.left} tween={false} />
            </Explainable>) }]}
        {...(nextText === undefined ? {} : { next: nextText })}
        actions={hasActs ? actions : undefined}
        history={history}
        tabs={[
          { id: "budget", label: t("swHiring.budTabBudget"), render: () => (
            <div className={h.stack}>
              <Card pad="md">
                <div className={h.meterBlock}>
                  <BudgetMeter size="md" label={r.title}
                    firstYear={r.cost.firstYear}
                    committed={(r.committed?.amount ?? 0n) as
                      BudgetRow["left"]}
                    offered={(r.offered?.amount ?? 0n) as
                      BudgetRow["left"]} />
                  <MeterKey />
                </div>
              </Card>
              <Card pad="md">
              <KeyValues items={[
                { label: t("swHiring.gDepartment"), value: r.departmentText },
                { label: t("swHiring.budColOwner"), value: r.ownerName },
                { label: t("swHiring.budKvBudgetedAt"), value: r.gradeText },
                { label: t("swHiring.gStart"), value: r.start.display },
                { label: t("swHiring.budColSignOff"),
                  value: r.signedOff === null ? t("swHiring.budKvWaitingGm")
                  : `${r.signedOff.name}, ${r.signedOff.on.display}` },
                { label: t("swHiring.budCommitted"),
                  value: r.committed === null
                  ? t("swHiring.budKvNothing") : <>{`${r.committed.label}, ` +
                    `${r.committed.who}: `}<Money
                    value={r.committed.amount} size="sm" tween={false} /></> },
                { label: t("swHiring.budOffered"), value: r.offered === null
                  ? t("swHiring.budKvNothing") : <>{`${r.offered.label}, ` +
                    `${r.offered.who}: `}<Money
                    value={r.offered.amount} size="sm" tween={false} /></> },
                { label: t("swHiring.budKvRequest"), value: req === undefined
                  ? t("swHiring.budKvNoneYet") : <a className={h.link}
                    href={requestHref(req.id)}>{`${req.number}, ` +
                    data.hiring.statusText[req.status].toLowerCase()}</a> },
              ]} />
              <p className={h.quiet}>{r.note}</p>
              </Card>
            </div>
          ) },
          { id: "months", label: t("swHiring.budTabMonths"), render: () => (
            <CostTables cost={r.cost} title={r.title} />
          ) }]} />
      <AskChange row={r} open={asking} onClose={() => setAsking(false)} />
      <Sheet open={declining} title={t("swHiring.budDeclineTitle")}
        onClose={() => setDeclining(false)}>
        <form className={h.stack} onSubmit={(e) => {
          e.preventDefault();
          if (note.trim() === "") return;
          decide("declined", note.trim());
          setNote("");
          setDeclining(false);
        }}>
          <label className={h.field}>
            <span>{t("swHiring.budWhyHr")}</span>
            <textarea value={note} required
              onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className={h.actions}>
            <button type="submit" className={`${b.btn} ${b.primary}`}>
              {t("swHiring.gDecline")}</button>
          </div>
        </form>
      </Sheet>
    </>
  );
}

/**
 * A change waiting for the General manager: the budget now, the first
 * year asked, and what would be left once it is signed off, each with
 * its working, so the decision is made with the cost in view.
 */
function askStats(r: BudgetRow, after: BudgetRow, t: T) {
  return [
    { label: t("swHiring.budStatNow"), value: (
      <ExplainHere k={r.id} row={r} kind="year">
        <Money value={r.cost.firstYear} tween={false} />
      </ExplainHere>) },
    { label: t("swHiring.budStatIfSigned"), value: (
      <ExplainHere k={`${r.id}:ask`} row={after} kind="year">
        <Money value={after.cost.firstYear} tween={false} />
      </ExplainHere>) },
    { label: t("swHiring.budStatLeftIfSigned"), value: (
      <ExplainHere k={`${r.id}:ask`} row={after} kind="left">
        <Money value={after.left} tween={false} />
      </ExplainHere>) }];
}

function ExplainHere(p: { k: string; row: BudgetRow; kind: "year" |
  "left"; children: ReactNode }) {
  const { data } = useDemo();
  const ex = data.hiring.explain;
  const r = p.row;
  return (
    <Explainable explanation={p.kind === "year"
      ? ex.firstYear(p.k, r.title, r.cost) : ex.left(p.k, r.title, {
        firstYear: r.cost.firstYear, committed: r.committed,
        offered: r.offered })}>{p.children}</Explainable>
  );
}

/** HR asks the General manager to move a position's budget. */
function AskChange(p: { row: BudgetRow; open: boolean; onClose(): void }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const { t } = useLocale();
  const role = data.hiring.roles().find((x) => x.jobKey === p.row.jobKey);
  const [grade, setGrade] = useState(p.row.grade);
  const [steps, setSteps] = useState(Math.min(p.row.steps + 1,
    data.hiring.maxSteps));
  const [why, setWhy] = useState("");
  const [problem, setProblem] = useState("");
  const gm = state.role === "gm";
  const cost = useMemo(() => data.hiring.cost(grade, steps, p.row.startIso),
    [data, grade, steps, p.row.startIso]);
  const lo = Math.min(role?.gradeMin ?? p.row.grade, p.row.grade);
  const hi = Math.max(role?.gradeMax ?? p.row.grade, p.row.grade);
  return (
    <Sheet open={p.open} title={t(gm ? "swHiring.budBtnChange"
      : "swHiring.budBtnAsk")} onClose={p.onClose}>
      <form className={h.stack} onSubmit={(e) => {
        e.preventDefault();
        if (grade === p.row.grade && steps === p.row.steps) {
          setProblem(t("swHiring.budProblemSame"));
          return;
        }
        if (why.trim() === "") {
          setProblem(t(gm ? "swHiring.budProblemWhyGm"
            : "swHiring.budProblemWhyHr"));
          return;
        }
        const id = nextAskId(state);
        dispatch({ type: "budget-ask", ask: { kind: "change",
          budgetId: p.row.id, grade, steps, reason: why.trim(),
          jobKey: p.row.jobKey, departmentId: p.row.departmentId,
          startIso: p.row.startIso, by: actor.id, role: actor.role,
          on: actor.on } });
        toast.show(t(gm ? "swHiring.budToastChanged"
          : "swHiring.budToastAsked", { title: p.row.title }),
        () => dispatch({ type: "budget-ask-undo", id }));
        setWhy("");
        setProblem("");
        p.onClose();
      }}>
        <label className={h.field}>
          <span>{t("swHiring.gGrade")}</span>
          <select value={grade} onChange={(e) =>
            setGrade(Number(e.target.value))}>
            {Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).map((g) => (
              <option key={g} value={g}>{t("swHiring.gGradeN",
                { grade: g })}</option>
            ))}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.budSteps")}</span>
          <select value={steps} onChange={(e) =>
            setSteps(Number(e.target.value))}>
            {Array.from({ length: data.hiring.maxSteps + 1 }, (_, i) => i)
              .map((n) => <option key={n} value={n}>{String(n)}</option>)}
          </select>
        </label>
        <dl className={h.figures}>
          <div><dt>{t("swHiring.budFirstYearNow")}</dt><dd><Money
            value={p.row.cost.firstYear} size="sm" tween={false} /></dd></div>
          <div><dt>{t("swHiring.budFirstYearAsked")}</dt><dd><Money
            value={cost.firstYear} size="sm" tween={false} /></dd></div>
        </dl>
        <label className={h.field}>
          <span>{t("swHiring.budWhy")}</span>
          <textarea value={why} onChange={(e) => setWhy(e.target.value)} />
        </label>
        {problem !== "" && <p className={h.problems} role="alert">
          {problem}</p>}
        <div className={h.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {gm ? t("swHiring.budBtnChangeSign") : t("swHiring.gSendGm")}
          </button>
        </div>
      </form>
    </Sheet>
  );
}

/** The General manager adds a budgeted position: his own sign-off. */
function AddPosition(p: { open: boolean; onClose(): void }) {
  const { data, state, dispatch } = useDemo();
  const actor = useActor();
  const toast = useToast();
  const depts = data.hiring.departments();
  const { t } = useLocale();
  const [dept, setDept] = useState(depts[0]!.id);
  const roles = data.hiring.roles().filter((r) =>
    r.departmentIds.includes(dept));
  const [jobKey, setJobKey] = useState(roles[0]?.jobKey ?? "");
  const role = roles.find((r) => r.jobKey === jobKey) ?? roles[0];
  const [grade, setGrade] = useState(role?.gradeMin ?? 3);
  const [steps, setSteps] = useState(0);
  const [start, setStart] = useState(data.hiring.addDays(data.hiring.asOf,
    69));
  const [why, setWhy] = useState("");
  const [problem, setProblem] = useState("");
  const g = role === undefined ? grade : Math.min(Math.max(grade,
    role.gradeMin), role.gradeMax);
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(start) && start > data.hiring.asOf &&
    start <= data.hiring.lastStart;
  const cost = useMemo(() => ok ? data.hiring.cost(g, steps, start) : null,
    [data, g, steps, start, ok]);
  if (state.role !== "gm") return null;
  return (
    <Sheet open={p.open} title={t("swHiring.budAddTitle")}
      onClose={p.onClose}>
      <form className={h.stack} onSubmit={(e) => {
        e.preventDefault();
        if (role === undefined || !ok) {
          setProblem(t("swHiring.budAddProblem",
            { date: data.hiring.dateText(data.hiring.asOf) }));
          return;
        }
        const id = nextAskId(state);
        dispatch({ type: "budget-ask", ask: { kind: "add", budgetId: null,
          grade: g, steps, reason: why.trim() === ""
            ? "Added by the General manager." : why.trim(),
          jobKey: role.jobKey, departmentId: dept, startIso: start,
          by: actor.id, role: actor.role, on: actor.on } });
        toast.show(t("swHiring.budToastAdded", { title: role.title }), () =>
          dispatch({ type: "budget-ask-undo", id }));
        setProblem("");
        p.onClose();
      }}>
        <label className={h.field}>
          <span>{t("swHiring.gDepartment")}</span>
          <select value={dept} onChange={(e) => {
            setDept(e.target.value);
            const first = data.hiring.roles().find((r) =>
              r.departmentIds.includes(e.target.value));
            setJobKey(first?.jobKey ?? "");
            setGrade(first?.gradeMin ?? 3);
          }}>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.text}
            </option>)}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.gRole")}</span>
          <select value={role?.jobKey ?? ""} onChange={(e) => {
            setJobKey(e.target.value);
            setGrade(roles.find((r) => r.jobKey === e.target.value)
              ?.gradeMin ?? 3);
          }}>
            {roles.map((r) => <option key={r.jobKey} value={r.jobKey}>
              {r.title}</option>)}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.gGrade")}</span>
          <select value={g} onChange={(e) => setGrade(Number(e.target.value))}>
            {role !== undefined && Array.from({ length: role.gradeMax -
              role.gradeMin + 1 }, (_, i) => role.gradeMin + i).map((x) => (
              <option key={x} value={x}>{t("swHiring.gGradeN",
                { grade: x })}</option>))}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.budSteps")}</span>
          <select value={steps} onChange={(e) =>
            setSteps(Number(e.target.value))}>
            {Array.from({ length: data.hiring.maxSteps + 1 }, (_, i) => i)
              .map((n) => <option key={n} value={n}>{String(n)}</option>)}
          </select>
        </label>
        <label className={h.field}>
          <span>{t("swHiring.gStart")}</span>
          <input type="date" value={start} min={data.hiring.asOf}
            max={data.hiring.lastStart}
            onChange={(e) => setStart(e.target.value)} />
        </label>
        {cost !== null && (
          <dl className={h.figures}>
            <div><dt>{t("swHiring.gMonthFull")}</dt><dd><Money
              value={cost.monthly} size="sm" tween={false} /></dd></div>
            <div><dt>{t("swHiring.gFirstYear")}</dt><dd><Money
              value={cost.firstYear} size="sm" tween={false} /></dd></div>
          </dl>
        )}
        <label className={h.field}>
          <span>{t("swHiring.budWhyPosition")}</span>
          <textarea value={why} onChange={(e) => setWhy(e.target.value)} />
        </label>
        {problem !== "" && <p className={h.problems} role="alert">
          {problem}</p>}
        <div className={h.actions}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {t("swHiring.budBtnAddSign")}</button>
        </div>
      </form>
    </Sheet>
  );
}
