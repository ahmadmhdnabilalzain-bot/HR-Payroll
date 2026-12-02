import {
  useEffect, useRef, useState, type KeyboardEvent, type ReactNode,
} from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { svgUrl, turned, type Turn } from "./images";
import type { SamplePage } from "./types";
import s from "./docs.module.css";

const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3] as const;

/**
 * The page area: one page at a time, zoom, rotate, page navigation
 * and a full-screen mode (a phone starts in it). Every control is a
 * real button with a name; the keys + - R and the arrows work when
 * the page area has focus. The pages are the drawn sample, so the
 * mark is already on them.
 */
export function Viewer(p: { pages: SamplePage[]; title: string;
  startPage: number; tools?: ReactNode }) {
  const { t } = useLocale();
  const [page, setPage] = useState(p.startPage);
  const [zoom, setZoom] = useState(2);
  const [turn, setTurn] = useState<Turn>(0);
  const [full, setFull] = useState(() => typeof matchMedia === "function"
    && matchMedia("(max-width: 640px)").matches);
  const area = useRef<HTMLDivElement>(null);
  const last = p.pages.length - 1;
  useEffect(() => { setPage(Math.min(p.startPage, last)); },
    [p.startPage, last]);
  useEffect(() => {
    if (!full) return;
    const esc = (e: globalThis.KeyboardEvent): void => {
      if (e.key === "Escape") setFull(false);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [full]);
  const cur = p.pages[Math.min(page, last)];
  const z = STEPS[zoom] ?? 1;
  const more = (d: number): void => setZoom((x) =>
    Math.max(0, Math.min(STEPS.length - 1, x + d)));
  const key = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === "+" || e.key === "=") more(1);
    else if (e.key === "-") more(-1);
    else if (e.key === "r" || e.key === "R") setTurn((x) =>
      ((x + 90) % 360) as Turn);
    else if (e.key === "ArrowRight" && e.altKey) setPage((x) =>
      Math.min(last, x + 1));
    else if (e.key === "ArrowLeft" && e.altKey) setPage((x) =>
      Math.max(0, x - 1));
    else return;
    e.preventDefault();
  };
  if (cur === undefined) return null;
  const shown = turned(cur, turn);
  const box = (
    <Card pad="none" container className={s.stage}>
      <div className={s.bar} role="toolbar"
        aria-label={t("swProMeDocs.docViewControls")}>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewZoomOut")}
          disabled={zoom === 0} onClick={() => more(-1)}>−</button>
        <span className={s.read} role="status"
          aria-label={t("swProMeDocs.docViewZoom")}>
          {Math.round(z * 100)}%</span>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewZoomIn")}
          disabled={zoom === STEPS.length - 1}
          onClick={() => more(1)}>+</button>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewFitAria")}
          onClick={() => setZoom(2)}>{t("swProMeDocs.docViewFit")}</button>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewRotateAria")}
          onClick={() => setTurn((x) => ((x + 90) % 360) as Turn)}>
          {t("swProMeDocs.docViewRotate")}</button>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewPrevAria")}
          disabled={page === 0} onClick={() => setPage(page - 1)}>
          {t("swProMeDocs.docViewPrev")}</button>
        <span className={s.read} role="status"
          aria-label={t("swProMeDocs.docViewPage")}>
          {t("swProMeDocs.docViewPageOf", { page: page + 1,
            total: p.pages.length })}</span>
        <button type="button" className={s.tool}
          aria-label={t("swProMeDocs.docViewNextAria")}
          disabled={page >= last} onClick={() => setPage(page + 1)}>
          {t("swProMeDocs.docViewNext")}</button>
        <span className={s.grow} />
        {p.tools}
        {full && (
          <button type="button" className={s.tool} onClick={() => {
            setFull(false);
            setTimeout(() => document.getElementById("doc-panel")
              ?.scrollIntoView({ block: "start" }), 0);
          }}>{t("swProMeDocs.docViewDetails")}</button>
        )}
        <button type="button" className={s.tool} aria-pressed={full}
          onClick={() => setFull(!full)}>
          {full ? t("swProMeDocs.docViewCloseFull")
            : t("swProMeDocs.docViewFull")}</button>
      </div>
      <div className={s.canvas} ref={area} tabIndex={0} onKeyDown={key}
        role="group" aria-label={t("swProMeDocs.docViewCanvas",
          { title: p.title,
          page: page + 1, total: p.pages.length })}>
        <img className={s.sheet} src={svgUrl(shown.svg)}
          alt={t("swProMeDocs.docViewSheetAlt", { title: p.title,
            page: page + 1 })}
          data-doc-page={page} width={shown.w} height={shown.h}
          style={{ inlineSize: `${z * 100}%`, blockSize: "auto",
            minInlineSize: 240 }} />
      </div>
    </Card>
  );
  return full ? (
    <div className={s.full} role="dialog" aria-modal="true"
      aria-label={t("swProMeDocs.docViewFullAria",
        { title: p.title })}>
      {box}
    </div>
  ) : box;
}
