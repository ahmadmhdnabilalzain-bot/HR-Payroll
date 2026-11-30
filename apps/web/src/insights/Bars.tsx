import { useRef, useState } from "react";
import { formatNumber } from "../i18n/format";
import b from "../ui/button.module.css";
import { axisTicks, compactNumber, CopySlide, useContentWidth }
  from "../ui/templates/ChartKit";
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

const H = 240;
const TOP = 28;
const BOTTOM = 30;
const GUTTER = 44;

/**
 * Bars of counts, one per week: the same chart grammar as the report
 * charts (zero-based, a labelled axis with hairline gridlines, ink for
 * the focus bar, grey for the rest, a figure over each bar, copy as
 * slide) with a table of the same numbers one press away. Drawn at the
 * measured width, one unit to the pixel, so the text keeps the type
 * scale on a phone and on a wide screen. Counts are not amounts, so
 * Hide amounts leaves them alone. Static: nothing waits on motion.
 */
export function Bars(p: { points: BarPoint[]; label: string;
  valueHead: string; dateHead: string }) {
  const { say, lang } = useInsightsSay();
  const [table, setTable] = useState(false);
  const host = useRef<HTMLElement>(null);
  const measured = useContentWidth(host);
  const w = measured > 0 ? measured : 480;
  const n = p.points.length;
  const max = p.points.reduce((m, x) => Math.max(m, x.value), 0);
  const ticks = axisTicks(max);
  const top = ticks.at(-1) ?? 1;
  const plot = H - TOP - BOTTOM;
  const slot = n === 0 ? 0 : (w - GUTTER) / n;
  const bar = Math.max(8, Math.min(48, slot * 0.6));
  const y = (v: number): number => TOP + plot - v / top * plot;
  return (
    <figure className={t["chart"]} ref={host}>
      <figcaption className={l["cardHead"]}>
        <span className={l["h2"]}>{p.label}</span>
        <button type="button" className={`${b.btn} ${b.quiet}`}
          aria-pressed={table} onClick={() => setTable(!table)}>
          {say(table ? "f.chart" : "f.table")}</button>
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
                <td className={s["num"]}>{formatNumber(x.value, lang)}
                </td></tr>))}</tbody>
          </table>
        </div>
      ) : (
        <svg width={w} height={H} role="img" direction="ltr"
          className={t["chartSvg"]}
          aria-label={say("f.chartLabel", { what: p.label, n })}>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={GUTTER} x2={w} y1={y(v)} y2={y(v)}
                className={t["axis"]} />
              <text x={GUTTER - 8} y={y(v) + 4} textAnchor="end"
                className={t["tick"]}>{compactCount(v)}</text>
            </g>
          ))}
          {p.points.map((x, i) => {
            const h = Math.max(1, y(0) - y(x.value));
            const left = GUTTER + i * slot + (slot - bar) / 2;
            return (
              <g key={x.key}>
                <rect data-mark="" x={left} y={y(0) - h} width={bar}
                  height={h} rx={4}
                  className={x.focus === true ? t["markInk"]
                    : t["markGrey"]}>
                  <title>{`${x.label}: ${formatNumber(x.value, lang)}`}
                  </title>
                </rect>
                {(x.focus === true || slot >= 40) && (
                  <text data-label="" x={left + bar / 2}
                    y={y(0) - h - 8} textAnchor="middle"
                    className={x.focus === true ? t["valueInk"]
                      : t["value"]}>
                    {compactCount(x.value)}</text>
                )}
                <text x={left + bar / 2} y={H - 8} textAnchor="middle"
                  className={t["tick"]}>{x.label}</text>
              </g>);
          })}
        </svg>
      )}
      <CopySlide host={host} title={p.label} name="insights-chart" />
    </figure>
  );
}

/** "820", "2.1k", "12k", "1.2m": a count over a bar. */
export const compactCount = compactNumber;
