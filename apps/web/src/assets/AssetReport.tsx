import { useMemo } from "react";
import { hrefOf } from "../demo/route";
import { CellView, ReportPage, type Cell, Empty } from "../ui/templates";
import { Amt, Block, Method, Note, Tabs } from "./Bits";
import { pdfSections, reportOf } from "./report";
import type { Assets } from "./useAssets";
import s from "./assets.module.css";

function Grid(p: { title: string; columns: string[]; rows: Cell[][];
  total?: Cell[]; from: number; to?: number;
  href?: (r: number) => string | undefined }) {
  const end = p.to ?? p.columns.length;
  const isMoney = (j: number): boolean => j >= p.from && j < end;
  const cell = (c: Cell, j: number) => (
    <CellView c={c} money={isMoney(j)} />);
  return (
    <Block title={p.title} container={p.href !== undefined}
      informational={p.href === undefined}>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead><tr>{p.columns.map((c, j) => (
            <th key={c} className={isMoney(j) ? s.num : undefined}>{c}
            </th>))}</tr></thead>
          <tbody>
            {p.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => {
                const h = j === 0 ? p.href?.(i) : undefined;
                return <td key={j} className={isMoney(j) ? s.num
                  : undefined}>{h === undefined ? cell(c, j)
                    : <a href={h}>{cell(c, j)}</a>}</td>;
              })}</tr>))}
          </tbody>
          {p.total !== undefined && (
            <tfoot><tr className={s.total}>{p.total.map((c, j) => (
              <td key={j} className={isMoney(j) ? s.num : undefined}>
                {cell(c, j)}</td>))}</tr></tfoot>)}
        </table>
      </div>
    </Block>
  );
}

/** `#/assets/report`: the register as at the demo's date, by category
 * and by asset, with disposals and the part brought forward. */
export function AssetReport(p: { a: Assets }) {
  const { a } = p;
  const { say, w } = a;
  const m = useMemo(() => reportOf(w, say, a.lang, a.today),
    [w, say, a.lang, a.today]);
  const ids = w.assets.map((x) => x.id);
  return (
    <>
      <ReportPage title={say("rep.title")}
        period={say("rep.period", { day: a.day(a.today) })}
        columns={[{ label: m.main.columns[0]! },
          ...m.main.columns.slice(1).map((label) => ({ label, end: true,
            money: true }))]}
        rows={m.main.rows} total={m.main.total} explain={m.explain}
        note={say("rep.note")} csvName={`asset-register-${a.today}.csv`}
        pdf={{ sections: pdfSections(m, say), landscape: true }}
        meta={<Tabs at="report" say={say} />} framed />
      <div className={s.wrap}>
        <Method say={say} />
        {m.unrun.months > 0 && <Note linked>
          {say("rep.unrun", { n: m.unrun.months })}{" "}
          <Amt n={m.unrun.amount} />{" "}
          <a href={hrefOf("assets", "run")}>{say("tab.run")}</a></Note>}
        <Grid title={say("rep.byAsset")} columns={m.assets.columns}
          rows={m.assets.rows} total={m.assets.total} from={3} to={6}
          href={(r) => hrefOf("assets", ids[r]!)} />
        <Grid title={say("rep.disposals")} columns={m.disposals.columns}
          rows={m.disposals.rows} from={3} />
        {m.disposals.rows.length === 0 && (
          <div className={s.flatEmpty}>
            <Empty compact title={say("rep.noDisposals")} />
          </div>)}
        <Grid title={say("rep.agree")} columns={m.agree.columns}
          rows={m.agree.rows} total={m.agree.total} from={1} />
        <p className={s.muted}>{say("rep.agreeNote")}</p>
      </div>
    </>
  );
}

