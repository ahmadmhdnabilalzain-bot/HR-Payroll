import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useDemo } from "../../demo/state";
import { useChartMotion } from "../../ui/chartMotion";
import { compact } from "../../ui/templates";
import { CopySlide, HiddenChart, useCrosshair }
  from "../../ui/templates/ChartKit";
import k from "../../ui/templates/ChartKit.module.css";
import { useLocale } from "../../i18n/LocaleProvider";
import s from "./dash.module.css";

const HIDDEN = "••";

/** The element's content width, kept up to date. */
export function useBoxWidth(ref: RefObject<HTMLElement | null>): number {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return undefined;
    const read = (): void => setW(el.clientWidth);
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/** 1, 2, 2.5 or 5 times a power of ten, so the ticks read cleanly. */
export function niceStep(raw: number): number {
  if (raw <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
}

/** Zero-based axis ticks covering the largest value, in four steps. */
export function axisTicks(max: number): number[] {
  const step = niceStep(max / 4);
  const n = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: n + 1 }, (_, i) => i * step);
}

const GUTTER = 52;
const slotOf = (w: number, n: number): number =>
  (w - GUTTER) / Math.max(n, 1);

export interface TrendBar {
  key: string;
  /** "Sep": the month under the bar. */
  label: string;
  value: bigint;
  /** "Paid", "To sign off": the word under a marked month. */
  mark?: string;
  /** The month in focus (ink); a marked month that is not is dark grey. */
  focus?: boolean;
  /** Not final (a forecast, a run not yet paid): a dashed outline. */
  projected?: boolean;
}

/**
 * Payroll by month as bars from zero, with a visible axis (AED ticks)
 * and every month named. The marked months (last paid, this run) carry
 * a word and their figure; the run in focus is ink, the month before
 * dark grey, the rest light grey. Bars grow from zero once in view
 * (600 ms, the tiles' timeline) and tween on a data change
 * (ui/chartMotion); under reduced motion they are simply there.
 * Figures follow hide-amounts.
 */
export function TrendChart(p: { bars: TrendBar[]; label: string;
  height?: number;
  /** Each month opens its own page, by month key (the bar's link). */
  hrefOf?: (key: string, label: string) => string }) {
  const { state } = useDemo();
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const w = useBoxWidth(box);
  const hide = state.hideAmounts;
  const h = p.height ?? 300;
  const narrow = slotOf(w, p.bars.length) < 64;
  const top = 36;
  const bottom = narrow ? 30 : 48;
  const gutter = GUTTER;
  const plot = h - top - bottom;
  const max = p.bars.reduce((m, b) => Math.max(m, Number(b.value)), 0);
  const ticks = axisTicks(max);
  const scaleMax = ticks.at(-1) ?? 1;
  const y = (v: number): number => top + plot - (v / scaleMax) * plot;
  const slot = slotOf(w, p.bars.length);
  const bar = Math.max(10, Math.min(48, slot * 0.58));
  useChartMotion(svg, p.bars.map((b) => `${b.key}${b.value}`).join(),
    w > 0, { duration: 600 });
  const { t } = useLocale();
  const cross = useCrosshair((x) => {
    const i = Math.floor((x - gutter) / slot);
    return i >= 0 && i < p.bars.length ? i : -1;
  });
  const hot = cross.at < 0 ? undefined : p.bars[cross.at];
  const marked = p.bars.filter((b) => b.mark !== undefined).reverse();
  // Hide amounts: no chart at all, since a bar's height is a figure.
  if (hide) {
    return (
      <div className={s.trendBox} ref={box}><HiddenChart height={h} /></div>
    );
  }
  const projected = p.bars.some((b) => b.projected === true);
  return (
    <div className={s.trendBox} ref={box}>
      {marked.length > 0 && (
        <ul className={s.legend} aria-hidden="true">
          {marked.map((b) => (
            <li key={b.key}>
              <span className={s.swatch} data-focus={b.focus === true} />
              {`${b.label}, ${b.mark?.toLowerCase() ?? ""}`}
            </li>
          ))}
        </ul>
      )}
      {w > 0 && (
        <svg ref={svg} width={w} height={h} role="img" direction="ltr"
          aria-label={p.label} className={s.svg} {...cross.handlers}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={gutter} x2={w} y1={y(t)} y2={y(t)}
                className={t === 0 ? s.axisZero : s.grid} />
              <text x={gutter - 10} y={y(t) + 4} textAnchor="end"
                className={s.tick}>
                {t === 0 ? "0" : hide ? HIDDEN : compact(BigInt(t))}</text>
            </g>
          ))}
          <text x={0} y={12} className={s.tick}>AED</text>
          {p.bars.map((b, i) => {
            const v = Number(b.value);
            const x = gutter + i * slot + (slot - bar) / 2;
            const bh = Math.max(1, y(0) - y(v));
            const cls = b.focus === true ? s.barInk
              : b.mark !== undefined ? s.barDark : s.barLight;
            return (
              <g key={b.key}>
                <rect data-mark="" data-key={b.key} x={x} y={y(0) - bh}
                  width={bar} height={bh} rx={4}
                  className={b.projected === true ? k["dashed"] : cls}
                  {...(b.projected === true ? { style: { color: b.focus
                    === true ? "var(--color-text)"
                    : "var(--color-grey-700)" } } : {})}>
                  <title>{`${b.label}${b.mark === undefined ? ""
                    : `, ${b.mark.toLowerCase()}`}: ${hide ? HIDDEN
                    : `AED ${compact(b.value)}`}`}</title>
                </rect>
                {b.mark !== undefined && (!narrow || b.focus === true) && (
                  <text data-label="" x={x + bar / 2} y={y(v) - 10}
                    textAnchor="middle" className={b.focus === true
                      ? s.valueInk : s.value}>
                    {hide ? HIDDEN : compact(b.value)}</text>
                )}
                <text x={x + bar / 2} y={y(0) + 20} textAnchor="middle"
                  className={b.mark !== undefined ? s.tickInk : s.tick}>
                  {b.label}</text>
                {b.mark !== undefined && slot >= 64 && (
                  <text x={x + bar / 2} y={y(0) + 38} textAnchor="middle"
                    className={s.flag}>{b.mark}</text>
                )}
              </g>
            );
          })}
          {hot !== undefined && (
            <line className={k["cross"]} y1={top} y2={y(0)}
              x1={gutter + cross.at * slot + slot / 2}
              x2={gutter + cross.at * slot + slot / 2} />
          )}
        </svg>
      )}
      {w > 0 && p.hrefOf !== undefined && (
        <ul className={s.trendLinks}
          style={{ paddingInlineStart: gutter }}>
          {p.bars.map((b) => (
            <li key={b.key}>
              <a className={s.barLink} href={p.hrefOf?.(b.key, b.label)}
                aria-label={`Variance, ${b.label}`} />
            </li>
          ))}
        </ul>
      )}
      {hot !== undefined && (
        <span className={k["tip"]} role="status"
          style={{ insetInlineStart: gutter + cross.at * slot + slot / 2,
            insetBlockStart: Math.max(0, y(Number(hot.value)) - 40) }}>
          {`${hot.label}${hot.mark === undefined ? ""
            : `, ${hot.mark.toLowerCase()}`}: AED ${compact(hot.value)}`}
        </span>
      )}
      {projected && (
        <p className={s.legend}>
          <svg className={k["dashKey"]} viewBox="0 0 12 12"
            aria-hidden="true"><rect x="1" y="1" width="10" height="10"
              rx="2" className={k["dashed"]} style={{ color:
              "var(--color-text)" }} /></svg>
          {t("tpl.unpaid")}
        </p>
      )}
      <CopySlide host={box} title={p.label.split(";")[0] ?? p.label}
        name="chart" />
    </div>
  );
}
