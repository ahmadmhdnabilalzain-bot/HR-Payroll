import { useMemo, useState } from "react";
import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { Money } from "../ui/Money";
import { ReportPage } from "../ui/templates/ReportPage";
import { Amt, Page, Tabs } from "./Bits";
import { explainOrder, explainSum } from "./commit-explain";
import {
  ALL, choices, commitAll, FIGURES, filterRows, groupRows, signedNoOrder,
  sumOf, type CommitFilter, type GroupBy,
} from "./commit-rows";
import {
  commitCells, commitColumns, commitExtra, commitTotal, FIG_AT, FIG_COL,
  reqColumns,
} from "./commit-table";
import { ctxOf, money, type RepCtx } from "./report-ctx";
import type { Pur } from "./usePur";
import { Empty } from "../ui/templates";
import { Card, SectionHeader } from "../ui/kit";
import b from "../ui/button.module.css";
import r from "./purchase-rep.module.css";
import s from "../payables/payables.module.css";

/** `#/purchase/commitments`: open orders and what they commit. */
export function Commitments(p: { pur: Pur }) {
  const c = ctxOf(p.pur);
  const [f, setF] = useState<CommitFilter>(ALL);
  const [by, setBy] = useState<GroupBy>("supplier");
  const built = useMemo(() => {
    try {
      return { all: commitAll(c), ws: signedNoOrder(c) };
    } catch {
      return null;
    }
    // The slice, Payables, the day and the language: all it reads.
  }, [c.p, c.pay, c.today, c.lang]);
  if (built === null) {
    return <Page title={c.say("rep.commit.title")}>
      <Tabs at="commitments" say={c.say} />
      <p className={s.error} role="alert">{c.say("rep.error")}</p></Page>;
  }
  const rows = filterRows(built.all, f);
  const groups = groupRows(rows, by);
  const pick = choices(built.all);
  const total = sumOf(rows);
  const meta = (
    <Card variant="flat" pad="sm" container className={r.bar}>
      <Tabs at="commitments" say={c.say} />
      <label>{c.say("rep.f.supplier")}
        <select value={f.supplier} onChange={(e) =>
          setF({ ...f, supplier: e.target.value })}>
          <option value="">{c.say("rep.f.all")}</option>
          {pick.suppliers.map((x) =>
            <option key={x.id} value={x.id}>{x.name}</option>)}
        </select></label>
      <label>{c.say("rep.f.centre")}
        <select value={f.centre} onChange={(e) =>
          setF({ ...f, centre: e.target.value })}>
          <option value="">{c.say("rep.f.all")}</option>
          {pick.centres.map((x) =>
            <option key={x.id} value={x.id}>{x.name}</option>)}
        </select></label>
      <label className={r.check}>
        <input type="checkbox" checked={f.overdue} onChange={(e) =>
          setF({ ...f, overdue: e.target.checked })} />
        {c.say("rep.f.overdue")}</label>
    </Card>
  );
  return (
    <>
      <ReportPage title={c.say("rep.commit.title")}
        period={c.say("rep.asOf", { date: c.day(c.today) })} meta={meta}
        figure={{ label: c.say("rep.figure"),
          value: <Money value={money(total.open)} tween={false} />,
          explanation: explainSum(c, rows, "open", "total",
            c.say("rep.x.all")) }}
        columns={commitColumns(c)}
        rows={rows.map((x) => commitCells(c, x))}
        total={commitTotal(c, rows)}
        explain={(i, j) => {
          const fig = FIGURES[j - FIG_AT];
          if (fig === undefined) return undefined;
          const row = rows[i];
          return row === undefined
            ? explainSum(c, rows, fig, "total", c.say("rep.x.all"))
            : explainOrder(c, row, fig);
        }}
        rowHref={(i) => {
          const o = rows[i]?.order;
          return o === undefined ? undefined
            : hrefOf("purchase", "orders", o.id);
        }}
        note={built.all.length === 0 ? c.say("rep.commit.empty")
          : rows.length === 0 ? c.say("rep.commit.noneMatch")
            : c.say("rep.commit.note")}
        csvName={c.say("rep.commit.file")}
        framed
        pdf={commitExtra(c, groups, by, built.ws)} />
      <div className={`${s.wrap} ${r.below}`}>
        <Groups c={c} by={by} setBy={setBy} groups={groups}
          open={(key) => setF(by === "supplier"
            ? { ...f, supplier: key } : { ...f, centre: key })} />
        <NoOrder c={c} ws={built.ws} />
      </div>
    </>
  );
}

function Groups(p: { c: RepCtx; by: GroupBy; setBy: (b: GroupBy) => void;
  groups: ReturnType<typeof groupRows>; open: (key: string) => void }) {
  const { c } = p;
  return (
    <Card as="section" labelledBy="pur-groups" container>
      <SectionHeader id="pur-groups" title={c.say(p.by === "supplier"
        ? "rep.bySupplier" : "rep.byCentre")} />
      <div className={r.bar}>
        <label>{c.say("rep.f.group")}
          <select value={p.by} onChange={(e) =>
            p.setBy(e.target.value as GroupBy)}>
            <option value="supplier">{c.say("rep.f.bySupplier")}</option>
            <option value="centre">{c.say("rep.f.byCentre")}</option>
          </select></label>
      </div>
      {p.groups.length === 0
        ? <Empty compact title={c.say("rep.groupsNone")} />
        : <div className={s.scroll}><table className={s.table}>
          <thead><tr>
            <th>{c.say(p.by === "supplier" ? "rep.col.supplier"
              : "rep.col.centre")}</th>
            <th className={s.num}>{c.say("rep.col.count")}</th>
            {FIGURES.map((x) => <th key={x} className={s.num}>
              {c.say(FIG_COL[x])}</th>)}
          </tr></thead>
          <tbody>{p.groups.map((g) => (
            <tr key={g.key}>
              <td><button type="button"
                className={`${b.btn} ${b.quiet} ${r.open}`}
                onClick={() => p.open(g.key)}>{g.label}</button></td>
              <td className={s.num}>{g.rows.length}</td>
              {FIGURES.map((x) => <td key={x} className={s.num}>
                <Explainable explanation={explainSum(c, g.rows, x,
                  `${p.by}:${g.key}`, g.label)}><Amt n={g[x]} />
                </Explainable></td>)}
            </tr>))}
          </tbody></table></div>}
    </Card>
  );
}

function NoOrder(p: { c: RepCtx; ws: ReturnType<typeof signedNoOrder> }) {
  const { c } = p;
  const cols = reqColumns(c);
  return (
    <Card as="section" labelledBy="pur-no-order" container>
      <SectionHeader id="pur-no-order" title={c.say("rep.noOrder")} />
      <p className={s.muted}>{c.say("rep.noOrderNote")}</p>
      {p.ws.length === 0
        ? <p className={s.muted}>{c.say("rep.noOrderNone")}</p>
        : <div className={s.scroll}><table className={s.table}>
          <thead><tr>{cols.map((x) => <th key={x.label}
            className={x.end === true ? s.num : undefined}>{x.label}</th>)}
          </tr></thead>
          <tbody>{p.ws.map((w) => (
            <tr key={w.req.id}>
              <td><a href={hrefOf("purchase", "requisitions", w.req.id)}>
                {w.req.number}</a></td>
              <td>{w.req.title}</td><td>{w.centre}</td>
              <td>{c.day(w.req.neededBy)}</td>
              <td className={s.num}><Amt n={w.estimate} /></td>
            </tr>))}
          </tbody></table></div>}
    </Card>
  );
}
