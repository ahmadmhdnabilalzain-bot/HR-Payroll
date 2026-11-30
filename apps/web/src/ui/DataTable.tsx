import type { ReactNode } from "react";
import s from "./DataTable.module.css";

export interface Column<R> {
  key: string;
  head: string;
  /** Numbers and money: end-aligned, tabular figures. */
  end?: boolean;
  cell: (row: R) => ReactNode;
  /** The row's name: its cell is a row header (`th scope="row"`). */
  rowHead?: boolean;
}

/**
 * The one table. Money columns set `end`; render amounts with
 * `<Money>` so they mask when amounts are hidden. A row with `href`
 * is a whole-row link (the first cell holds the real anchor and
 * stretches over the row); an empty cell reads as an en dash.
 */
export function DataTable<R>(p: { caption: string; columns: Column<R>[];
  rows: R[]; rowKey: (r: R) => string;
  /** The row's destination (`#/...`); the first cell becomes the link. */
  href?: (r: R) => string | undefined;
  /** A totals row under the lines: one cell per column. */
  totals?: Record<string, ReactNode>;
  /** `data-*` attributes for a row (a test or script hook). */
  rowData?: (r: R) => Record<`data-${string}`, string>;
  empty?: ReactNode }) {
  if (p.rows.length === 0 && p.empty !== undefined) return <>{p.empty}</>;
  return (
    <div className={s["wrap"]}>
      <table className={s["table"]}>
        <caption className="visually-hidden">{p.caption}</caption>
        <thead>
          <tr>
            {p.columns.map((c) => (
              <th key={c.key} scope="col"
                data-end={c.end === true || undefined}>{c.head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {p.rows.map((r) => {
            const to = p.href?.(r);
            return (
              <tr key={p.rowKey(r)} className={s["row"]}
                data-link={to !== undefined || undefined}
                data-rowlink={to !== undefined ? "" : undefined}
                {...(p.rowData?.(r) ?? {})}>
                {p.columns.map((c, i) => {
                  const body = i === 0 && to !== undefined
                    ? <a href={to}>{dash(c.cell(r))}</a>
                    : dash(c.cell(r));
                  return c.rowHead === true ? (
                    <th key={c.key} scope="row" className={s["rowHead"]}
                      data-end={c.end === true || undefined}>{body}</th>
                  ) : (
                    <td key={c.key} data-end={c.end === true || undefined}>
                      {body}</td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        {p.totals !== undefined && (
          <tfoot>
            <tr>
              {p.columns.map((c) => (
                <td key={c.key} data-end={c.end === true || undefined}>
                  {p.totals?.[c.key] ?? null}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function dash(n: ReactNode): ReactNode {
  return n === null || n === undefined || n === ""
    ? <span className={s["none"]}>–</span> : n;
}
