import { useCallback, useLayoutEffect, useState, type PointerEvent,
  type RefObject } from "react";
import { PRODUCT_NAME } from "../../brand";
import { useLocale } from "../../i18n/LocaleProvider";
import { copyChart } from "../chartExport";
import { useOptionalToast } from "../Toast";
import b from "../button.module.css";
import s from "./ChartKit.module.css";

/**
 * The chart grammar's shared parts (24cq, dataviz): the hidden panel,
 * the copy-as-slide action and the crosshair. One focus period in ink,
 * the rest in the grey ramp, end labels on the marks, a dashed outline
 * for a forecast or an unpaid month: those live in each chart; what
 * every chart shares is here.
 */

/**
 * Hide amounts: the chart is not drawn at all (a bar's height is a
 * figure), so no number is in the DOM text, a title or an aria label.
 * A hatched panel at the chart's size says so in a word.
 */
export function HiddenChart(p: { height: number }) {
  const { t } = useLocale();
  return (
    <div className={s["hiddenChart"]} style={{ blockSize: p.height }}
      role="img" aria-label={t("tpl.chartHidden")}>
      <span>{t("tpl.chartHidden")}</span>
      <small>{t("tpl.chartHiddenNote")}</small>
    </div>
  );
}

/**
 * Copy as slide: the chart with its title and a source line as a PNG
 * on the clipboard (or a download). It reads the first SVG in `host`.
 */
export function CopySlide(p: { host: RefObject<HTMLElement | null>;
  title: string; name: string }) {
  const { t, lang } = useLocale();
  const toast = useOptionalToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(async () => {
    const svg = p.host.current?.querySelector("svg");
    if (svg === null || svg === undefined) return;
    setBusy(true);
    try {
      const how = await copyChart(svg as SVGSVGElement, p.title,
        t("tpl.chartSource", { product: PRODUCT_NAME[lang] }), p.name);
      toast?.show(how === "copied" ? t("tpl.slideCopied")
        : t("tpl.slideSaved"));
    } finally {
      setBusy(false);
    }
  }, [p.host, p.title, p.name, t, toast]);
  return (
    <button type="button" data-copy-slide=""
      className={`${b["btn"]} ${b["quiet"]} ${s["copySlide"]}`}
      aria-busy={busy} disabled={busy}
      onClick={() => { void run(); }}>
      {t("tpl.copySlide")}
    </button>
  );
}

/**
 * The crosshair: the slot under the pointer (or focused with the
 * arrow keys) and where to draw the line. `slot(x)` maps a pixel
 * across the SVG to a mark's index, or -1 outside the plot.
 */
export function useCrosshair(slot: (x: number) => number) {
  const [at, setAt] = useState(-1);
  const move = useCallback((e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(slot(e.clientX - r.left));
  }, [slot]);
  return { at, setAt, handlers: { onPointerMove: move,
    onPointerLeave: () => setAt(-1) } };
}

/**
 * The element's content width (padding left out), kept up to date:
 * every chart is drawn at this many pixels, one unit to the pixel, so
 * its text is the size the type scale says on every screen.
 */
export function useContentWidth(ref: RefObject<HTMLElement | null>):
  number {
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === null) return undefined;
    const inner = (): number => {
      const cs = getComputedStyle(el);
      return el.clientWidth - (parseFloat(cs.paddingLeft) || 0) -
        (parseFloat(cs.paddingRight) || 0);
    };
    setW(inner());
    if (typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(inner()));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/**
 * A count or an amount in short form: "820", "2.1k", "12k", "1.2m".
 * Under 10k it keeps one decimal, so bars of 1.9k and 2.8k do not both
 * read "2k"; a trailing ".0" is dropped.
 */
export function compactNumber(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "\u2212" : "";
  const one = (v: number): string => String(Math.round(v * 10) / 10);
  if (a >= 999500) {
    const m = a / 1e6;
    return `${sign}${m >= 10 ? Math.round(m) : one(m)}m`;
  }
  if (a >= 9950) return `${sign}${Math.round(a / 1e3)}k`;
  if (a >= 1e3) return `${sign}${one(a / 1e3)}k`;
  return `${sign}${Math.round(a)}`;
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
