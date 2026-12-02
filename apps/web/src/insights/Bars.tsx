import { useRef, useState } from "react";
import { formatCount } from "../i18n/format";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { CopySlide } from "../ui/templates/ChartKit";
import t from "../ui/templates/templates.module.css";
import { useInsightsSay } from "./useSayLang";
import s from "./insights.module.css";
import l from "../ledger/ledger.module.css";

export interface BarPoint {
  key: string;
  label: string;
  value: number;
  /** The last bar (the week in focus) is drawn in ink. */
  focus?: boolean;
}

const W = 640;
const H = 220;
const TOP = 24;
const BOTTOM = 30;

/**
 * Bars of counts, one per week: the same chart grammar as the report
 * charts (ink for the focus bar, grey for the rest, a figure over each
 * bar, copy as slide) with a table of the same numbers one press away.
 * Counts are not amounts, so Hide amounts leaves them alone. Static:
 * nothing waits on motion to be visible.
 */
export function Bars(p: { points: BarPoint[]; label: string;
  valueHead: string; dateHead: string }) {
  const { say, lang } = useInsightsSay();
  const [table, setTable] = useState(false);
  const host = useRef<HTMLElement>(null);
  const n = p.points.length;
  const max = p.points.reduce((m, x) => Math.max(m, x.value), 0);
  const slot = n === 0 ? 0 : W / n;
  const bar = Math.max(8, Math.min(48, slot * 0.56));
  const plot = H - TOP - BOTTOM;
  return (
    <Card as="section" ariaLabel={p.label}>
    <figure className={t["chart"]} ref={host}>
      <figcaption>
        <SectionHeader level={2} title={p.label} action={
          <button type="button" className={`${b.btn} ${b.quiet}`}
            aria-pressed={table} onClick={() => setTable(!table)}>
            {say(table ? "f.chart" : "f.table")}</button>} />
      </figcaption>
      {table ? (
        <div className={s["scroll"]} role="region" tabIndex={0}
          aria-label={p.label}>
          <table className={l["table"]}>
            <thead><tr><th scope="col">{p.dateHead}</th>
              <th scope="col" className={s["num"]}>{p.valueHead}</th>
            </tr></thead>
            <tbody>{p.points.map((x) => (
              <tr key={x.key}><td>{x.label}</td>
                <td className={s["num"]}>{formatCount(x.value, lang)}
                </td></tr>))}</tbody>
          </table>
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
          direction="ltr" className={t["chartSvg"]}
          aria-label={say("f.chartLabel", { what: p.label, n })}>
          <line x1={0} x2={W} y1={TOP + plot} y2={TOP + plot}
            className={t["axis"]} />
          {p.points.map((x, i) => {
            const h = max === 0 ? 1 : Math.max(1, x.value / max * plot);
            const left = i * slot + (slot - bar) / 2;
            return (
              <g key={x.key}>
                <rect data-mark="" x={left} y={TOP + plot - h} width={bar}
                  height={h} rx={4}
                  className={x.focus === true ? t["markInk"]
                    : t["markGrey"]}>
                  <title>{`${x.label}: ${formatCount(x.value, lang)}`}
                  </title>
                </rect>
                <text x={left + bar / 2} y={TOP + plot - h - 8}
                  textAnchor="middle" className={x.focus === true
                    ? t["valueInk"] : t["value"]}>
                  {compactCount(x.value)}</text>
                <text x={left + bar / 2} y={H - 8} textAnchor="middle"
                  className={t["tick"]}>{x.label}</text>
              </g>);
          })}
        </svg>
      )}
      <CopySlide host={host} title={p.label} name="insights-chart" />
    </figure>
    </Card>
  );
}

/** "820", "12k", "1.2m": a count over a bar. */
export function compactCount(v: number): string {
  if (v >= 1e6) return `${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}m`;
  if (v >= 1e3) return `${Math.round(v / 1e3)}k`;
  return String(Math.round(v));
}
