import { useEffect, useId, useRef, useState, type CSSProperties,
  type ReactNode, type RefObject } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { Icon } from "../Icon";
import { Card } from "../kit";
import { FaceWithGrade } from "../GradeChip";
import { useGlide } from "../glide";
import b from "../button.module.css";
import { PageFoot } from "./PageFoot";
import { lastRecord, saveView, savedView } from "./listMotion";
import { useEntrance, useListFlip, useSwapIn } from "./listEnter";
import { maskNode, useMaskText } from "../mask";
import { DownloadPdf, type PdfDoc } from "../../pdf";
import { DownloadData } from "../DownloadData";
import { PageHead, type Crumb } from "./PageHead";
import type { HeaderState } from "./StateWord";
import s from "./templates.module.css";
import m from "./motion.module.css";
import { useRowLink } from "../RowLink";

export interface ListColumn<T> {
  key: string;
  label: string;
  /** Right-aligned (numbers, money). */
  end?: boolean;
  render(row: T): ReactNode;
}

export interface ListSegment<T> {
  id: string;
  label: string;
  match(row: T): boolean;
}

/** A short list's summary band: a count by status. */
export interface ListSummary {
  label: string;
  value: ReactNode;
}

/**
 * The column headers stick under the app bar: its height (the demo
 * strip and the bar, which differ on phones) goes in --bar-h.
 */
function useBarHeight(): void {
  useEffect(() => {
    const bar = document.querySelector("header");
    if (bar === null || getComputedStyle(bar).position !== "sticky") {
      return undefined;
    }
    const put = (): void => {
      const top = parseFloat(getComputedStyle(bar).top) || 0;
      document.documentElement.style.setProperty("--bar-h",
        `${top + bar.offsetHeight}px`);
    };
    put();
    const watch = new ResizeObserver(put);
    watch.observe(bar);
    return () => watch.disconnect();
  }, []);
}

/** J and K move focus down and up the rows (not while typing). */
function useRowKeys(host: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = host.current;
    if (el === null) return undefined;
    const on = (e: KeyboardEvent): void => {
      const k = e.key.toLowerCase();
      if ((k !== "j" && k !== "k") || e.metaKey || e.ctrlKey ||
        e.altKey) return;
      const a = document.activeElement;
      if (a instanceof HTMLElement && (a.isContentEditable ||
        /^(input|textarea|select)$/i.test(a.tagName))) return;
      const rows = [...el.querySelectorAll<HTMLElement>("a[data-row]")];
      if (rows.length === 0) return;
      const at = a === null ? -1 : rows.findIndex((r) => r === a ||
        r.contains(a));
      const next = k === "j" ? Math.min(rows.length - 1, at + 1)
        : Math.max(0, at < 0 ? 0 : at - 1);
      rows[next]?.focus();
      rows[next]?.scrollIntoView({ block: "nearest" });
      e.preventDefault();
    };
    document.addEventListener("keydown", on);
    return () => document.removeEventListener("keydown", on);
  }, [host]);
}

/** At this many rows or fewer, a summary band sits above the table. */
export const SHORT_LIST = 5;

/** Fewer rows than this: no search box (a glance finds the row). */
export const SEARCH_MIN = 8;

const isAll = (id: string, label: string): boolean =>
  id === "all" || /^all\b/i.test(label);

/** The band's figures: each segment but "All", else the count. */
function bandOf<T>(rows: T[], segs: ListSegment<T>[] | undefined,
  total: string): ListSummary[] {
  const out = (segs ?? []).filter((x) => !isAll(x.id, x.label))
    .map((x) => ({ label: x.label, value: rows.filter(x.match).length }))
    .filter((x) => x.value > 0);
  return out.length > 0 ? out : [{ label: total, value: rows.length }];
}

/**
 * LF, list with filters (navigation map, section 4): a search box, a
 * segmented filter with counts (it scrolls sideways past four), sticky
 * column headers, 56 px rows; a row links to its record. Column 0 is
 * the row's name: it wraps, it is never cut, and `avatar` puts the
 * person's initials beside it. `rowActions` puts buttons on the row
 * (an approval's Accept and Decline) in a column of their own.
 * Five rows or fewer get a summary band above. On phones each row is
 * two lines: the first column, then the rest.
 */
export function FilterList<T>(p: {
  title: string;
  lede?: string;
  back?: { label: string; href: string };
  crumbs?: Crumb[];
  columns: ListColumn<T>[];
  rows: T[];
  rowKey(row: T): string;
  /** Words a search should match for this row. */
  searchText?(row: T): string;
  searchPlaceholder?: string;
  /** More filters beside the search (a department picker). */
  filters?: ReactNode;
  segments?: ListSegment<T>[];
  /** The row's record; undefined leaves that row unlinked. */
  rowHref?(row: T): string | undefined;
  /** The person a row is about: their face beside the first column. */
  avatar?(row: T): { id: string; name: string } | undefined;
  /** Buttons on the row (secondary only; one filled button a page). */
  rowActions?(row: T): ReactNode;
  /** Desktop width of that column, in px (a row with three buttons). */
  actsWidth?: number;
  /** The short-list band; by default the segments' counts. */
  summary?: ListSummary[];
  empty: string;
  /** One action under the empty sentence. */
  emptyAction?: ReactNode;
  /** Where a sheet import lives, when this list has one (U24). */
  importHref?: string;
  actions?: ReactNode;
  /** A line under the lede (a figure, a status, page controls). */
  meta?: ReactNode;
  /** The head's state word; left out, the list says its size. */
  state?: HeaderState;
  /** The list as a PDF, from the rows in view (search and filter
   * applied): "Download PDF" joins the head. */
  pdf?(rows: T[]): PdfDoc;
}) {
  const { t } = useLocale();
  useBarHeight();
  // Search and filter outlive a trip to a record and back.
  const [key] = useState(() => location.hash);
  const [q, setQRaw] = useState(() => savedView()?.q ?? "");
  const [seg, setSegRaw] = useState(() => savedView()?.seg ??
    p.segments?.[0]?.id ?? "");
  const setQ = (v: string): void => {
    setQRaw(v);
    saveView(key, { q: v, seg });
  };
  const setSeg = (v: string): void => {
    setSegRaw(v);
    saveView(key, { q, seg: v });
  };
  // An empty or tiny list gets no search; a chip with nothing in it is
  // left out (never the first or the chosen one); one chip is no
  // choice, so then there is no chip row at all.
  const searching = p.searchText !== undefined &&
    p.rows.length >= SEARCH_MIN;
  const chips = (p.segments ?? []).filter((x, i) => i === 0 ||
    x.id === seg || p.rows.some(x.match));
  const chipRow = p.rows.length > 0 && chips.length > 1;
  const active = chipRow ? p.segments?.find((x) => x.id === seg)
    : undefined;
  const words = !searching ? []
    : q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = p.rows.filter((r) => (active === undefined ||
    active.match(r)) && words.every((w) =>
    (p.searchText?.(r) ?? "").toLowerCase().includes(w)));
  const band = p.rows.length > 0 && p.rows.length <= SHORT_LIST
    ? p.summary ?? bandOf(p.rows, p.segments, t("tpl.inList")) : [];
  const many = chips.length > 4;
  const segRow = useRef<HTMLDivElement>(null);
  useGlide(segRow, "seg");
  // Rows rise in once per route; a filter, a search or a decision
  // slides them to their new places (listEnter.ts).
  const host = useRef<HTMLDivElement>(null);
  useEntrance(host, ":scope > ul > li[data-key]", { scope: "rows" });
  useListFlip(host, shown.map(p.rowKey));
  useRowKeys(host);
  // The phone filter sheet is a popover: the chips are in the DOM once.
  const sheetId = useId();
  // The card is named by the page title (one visible title per page).
  const titleId = useId();
  // The primary action and the downloads sit in the card's header.
  const acts = p.actions === undefined && p.pdf === undefined ? undefined
    : p.pdf === undefined ? p.actions : <>{p.actions}<DownloadPdf
      doc={() => p.pdf!(shown)} /><DownloadData
      source={() => p.pdf!(shown)} /></>;
  const actsStyle = p.actsWidth === undefined ? undefined
    : { "--acts-w": `${p.actsWidth}px` } as CSSProperties;
  return (
    <div className={s.page}>
      <PageHead id={titleId} title={p.title} lede={p.lede} state={p.state ?? {
        word: p.rows.length === 0 ? t("tpl.stateEmpty")
          : t("tpl.stateRows", { n: p.rows.length }) }}
        back={p.back} crumbs={p.crumbs} meta={p.meta} />
      {band.length > 0 && (
        <div className={s.band} role="group" aria-label={t("tpl.summary")}>
          {band.map((x) => (
            <BandFigure key={x.label} x={x}
              seg={p.segments?.find((g) => g.label === x.label)?.id}
              chosen={seg} onSeg={setSeg} />
          ))}
        </div>
      )}
      <Card as="section" variant="flat" pad="none" className={s.lfCard}
        labelledBy={titleId}>
      <div className={s.lfHead}>
        <div className={s.lfTitleRow}>
          <span className={s.lfCount}>{p.rows.length}</span>
          {acts !== undefined && <div className={s.lfActs}>{acts}</div>}
        </div>
        {(searching || chipRow || (p.rows.length > 0 &&
          p.filters !== undefined)) && (
        <div className={s.toolbar}>
          {searching && (
            <label className={s.searchBox}>
              <Icon name="search" />
              <span className="visually-hidden">{t("tpl.search")}</span>
              <input type="search" value={q} autoComplete="off"
                placeholder={p.searchPlaceholder ?? t("tpl.search")}
                onChange={(e) => setQ(e.target.value)} />
            </label>
          )}
          {(chipRow || p.filters !== undefined) && (
            <>
              <button type="button" className={s.filterBtn}
                popoverTarget={sheetId}>{t("tpl.filter")}</button>
              <div id={sheetId} popover="auto" className={s.filterSheet}>
                <div className={s.filterHead}>
                  <h2 className={s.filterTitle}>{t("tpl.filter")}</h2>
                  <button type="button" className={s.filterClose}
                    aria-label={t("tpl.close")} popoverTarget={sheetId}
                    popoverTargetAction="hide">
                    <Icon name="x" size={20} />
                  </button>
                </div>
                {p.filters}
                {chipRow && (
                  <div className={s.segScroll} data-many={many}>
                    <div className={s.segments} role="group" ref={segRow}
                      aria-label={t("tpl.filter")}>
                      {chips.map((x) => (
                        <button key={x.id} type="button"
                          aria-pressed={seg === x.id}
                          onClick={() => setSeg(x.id)}>
                          {x.label}
                          <Count n={p.rows.filter(x.match).length} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        )}
      </div>
      <div className={m.host} ref={host}>
        {shown.length === 0 ? (
          <div className={s.emptyState} role="status">
            {p.rows.length > 0 && (words.length > 0 ||
              (active !== undefined && active !== p.segments?.[0])) ? (
              <>
                <span className={s.emptyKicker}>{t("tpl.noResults")}</span>
                <h2 className={s.emptyTitle}>{t("tpl.noMatchTitle")}</h2>
                <p>{t("tpl.noMatch", { n: p.rows.length })}</p>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => {
                    setQRaw("");
                    setSegRaw(p.segments?.[0]?.id ?? "");
                    saveView(key, { q: "", seg: p.segments?.[0]?.id ?? "" });
                  }}>{t("tpl.clearAll")}</button>
              </>
            ) : (
              <>
                <span className={s.emptyKicker}>{p.rows.length === 0
                  ? t("tpl.firstUse") : t("tpl.noResults")}</span>
                <h2 className={s.emptyTitle}>{p.rows.length === 0
                  ? t("tpl.emptyTitle") : t("tpl.nothingHere")}</h2>
                <p>{p.empty}</p>
                <span className={s.emptyActs}>
                  {p.emptyAction}
                  {p.importHref !== undefined && (
                    <a className={s.emptyLink} href={p.importHref}>
                      {t("tpl.importSheet")}</a>
                  )}
                </span>
              </>
            )}
          </div>
        ) : (
          <ul className={s.list} aria-label={p.title}
            data-avatar={p.avatar !== undefined}
            style={actsStyle}>
            <li className={p.rowActions === undefined ? undefined
              : s.actRow} aria-hidden="true">
              <span className={s.listHead}>
                {p.columns.map((c) => (
                  <span key={c.key} data-end={c.end === true}>{c.label}</span>
                ))}
              </span>
              {p.rowActions !== undefined && <span className={s.headActs} />}
            </li>
            {shown.map((r) => <Row key={p.rowKey(r)} k={p.rowKey(r)}
              p={p} r={r} />)}
          </ul>
        )}
      </div>
      <div className={s.lfFoot}>
        <span className={s.shown} aria-live="polite">
          {t("tpl.shown", { n: shown.length, total: p.rows.length })}
        </span>
        <PageFoot />
      </div>
      </Card>
    </div>
  );
}

/**
 * One band figure. A segment's count opens the list behind it (that
 * filter); a figure with no segment (the total) is static.
 */
function BandFigure(q: { x: ListSummary; seg: string | undefined;
  /** The segment the list shows now. */
  chosen: string; onSeg(id: string): void }) {
  const seg = q.seg;
  const row = useRowLink({ onActivate: seg === undefined ? undefined
    : () => q.onSeg(seg), label: `${q.x.value} ${q.x.label}: show these` });
  const body = (
    <>
      <span className={`${s.bandValue} tabular`}>{q.x.value}</span>{" "}
      <span className={s.bandLabel}>{q.x.label}</span>
    </>
  );
  if (seg === undefined) return <div data-static="">{body}</div>;
  return <div {...row} aria-pressed={q.chosen === seg}>{body}</div>;
}

/** A segment's count: on a change the new number rises in whole (never
 * a number in between). */
function Count(p: { n: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useSwapIn(ref, p.n);
  // Zero says nothing on a chip: no number.
  return <span className="tabular" ref={ref}>{p.n === 0 ? "" : p.n}</span>;
}

type RowProps<T> = Pick<Parameters<typeof FilterList<T>>[0],
  "columns" | "rowHref" | "avatar" | "rowActions">;

function Row<T>(q: { p: RowProps<T>; r: T; k: string }) {
  const { p, r } = q;
  const mask = useMaskText();
  const href = p.rowHref?.(r);
  const who = p.avatar?.(r);
  const opens = href !== undefined;
  const current = href !== undefined && href === lastRecord();
  // The row is never a link: its first cell holds the one link, which
  // stretches over the row (.rowOpen::after); other cell links sit above.
  const cells = p.columns.map((c, i) => {
    const body = maskNode(mask, c.render(r));
    if (i > 0) return (
      <span key={c.key} className={s.cell} data-end={c.end === true}>
        <span className={s.cellLabel}>{c.label}</span>
        {body}
      </span>
    );
    const main = (
      <>
        {who !== undefined && <FaceWithGrade id={who.id} name={who.name} />}
        <span className={s.cellText}>{body}</span>
      </>
    );
    return (
      <span key={c.key} className={s.cellMain} data-row-main="">
        {href === undefined ? main : (
          <a className={s.rowOpen} href={href} data-row=""
            aria-current={current ? "true" : undefined}
            data-row-name={who?.name}>{main}</a>
        )}
      </span>
    );
  });
  const row = (
    <div className={s.row} data-linked={opens ? "" : undefined}
      data-current={current ? "true" : undefined}>{cells}</div>
  );
  if (p.rowActions === undefined) return <li data-key={q.k}>{row}</li>;
  return (
    <li className={s.actRow} data-key={q.k}>
      {row}
      <span className={s.rowActs}>{p.rowActions(r)}</span>
    </li>
  );
}
