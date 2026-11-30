import { useCallback, useState, type PointerEvent, type RefObject }
  from "react";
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
