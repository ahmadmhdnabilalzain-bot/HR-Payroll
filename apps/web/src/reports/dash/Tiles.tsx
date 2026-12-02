import { useRef, type ReactNode } from "react";
import { Explainable } from "../../components/explain";
import type { Explanation } from "../../components/explain/types";
import { formatNumber, MINUS } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { Money } from "../../ui/Money";
import { StatTile } from "../../ui/kit";
import {
  AlarmClock, Banknote, BarChart3, ListChecks, Plane, Users, Wallet,
  type LucideIcon,
} from "../../ui/kit/icons";
import { useEntrance } from "../../ui/templates/listEnter";
import type { Change, Figure, TileModel } from "./model";
import { Sparkline, ZeroBars } from "./Sparkline";
import s from "./dash.module.css";

/** The icon of each dashboard tile, by its id. */
const ICON: Record<string, LucideIcon> = {
  paid: Users, "before-approval": ListChecks, net: Wallet,
  gross: Banknote, leave: Plane, overtime: AlarmClock,
};

/** A tile's figure at 28 px: money through <Money/>, counts as text. */
export function FigureView(p: { f: Figure }) {
  const { lang } = useLocale();
  return (
    <span className={s.tileFigure}>
      {p.f.kind === "money"
        ? <Money value={p.f.fils} tween={false} />
        : <span className="tabular">{formatNumber(p.f.n, lang)}</span>}
      {p.f.kind === "count" && p.f.unit !== undefined && p.f.unit !== "" && (
        <span className={s.tileUnit}>{p.f.unit}</span>
      )}
    </span>
  );
}

/** "+AED 5.00 against Sep", "+1 day against Sep", "Same as Sep". */
export function ChangeView(p: { c: Change;
  /** Where the change is explained (the variance report): a link. */
  href?: string | undefined }) {
  const { lang } = useLocale();
  const c = p.c;
  if (c === null) return null;
  const box = (children: ReactNode): ReactNode => p.href === undefined
    ? <span className={s.tileChange}>{children}</span>
    : <a className={`${s.tileChange} ${s.changeLink}`}
      href={p.href}>{children}</a>;
  if (c.kind === "money") {
    return box(c.fils === 0n ? `Same as ${c.against}` : (
      <><Money value={c.fils} size="sm" signed tween={false} />
        {` against ${c.against}`}</>
    ));
  }
  if (c.n === 0) return box(`Same as ${c.against}`);
  const abs = Math.abs(c.n);
  const unit = c.unit === undefined ? ""
    : ` ${abs === 1 ? c.unit.replace(/s$/, "") : c.unit}`;
  return box(<>
    <span className="tabular">
      {`${c.n < 0 ? MINUS : "+"}${formatNumber(abs, lang)}${unit}`}
    </span>
    {` against ${c.against}`}
  </>);
}

function Meter(p: { part: number; whole: number }) {
  const share = Math.min(1, p.part / Math.max(p.whole, 1));
  return (
    <span className={s.meter} aria-hidden="true">
      <span className={s.meterFill} style={{ "--k": share.toFixed(3) } as
        object} />
    </span>
  );
}

/**
 * One tile: a StatTile with its icon, the label, the figure (with its
 * working when it has one), the context line, the change against last
 * month and the sparkline (or meter) in its foot.
 */
function Tile(p: { t: TileModel; why?: Explanation | undefined;
  /** The tile has a working and a page: the label is the link. */
  labelHref?: string;
  /** Where its change against last month is explained. */
  changeHref?: string | undefined;
  /** The whole tile is a link (it has no working of its own). */
  href?: string }) {
  const t = p.t;
  const figure = <FigureView f={t.figure} />;
  const label = p.labelHref === undefined ? t.label : (
    <a className={`${s.tileLabel} ${s.tileLink}`} href={p.labelHref}>
      {t.label}</a>);
  // A tile holding a control (its working, its label or change link) is
  // not informational; only a plain figure is a flat, static tile.
  const holds = p.why !== undefined || p.labelHref !== undefined
    || (p.changeHref !== undefined && t.change !== null);
  return (
    <StatTile label={label} icon={ICON[t.id] ?? BarChart3}
      {...(p.href !== undefined ? { href: p.href }
        : !holds ? { flat: true as const } : {})}
      value={p.why === undefined ? figure : (
        <Explainable explanation={p.why}>{figure}</Explainable>)}
      sub={(
        <span className={s.tileBody}>
          {t.sub !== undefined && <span className={s.tileSub}>{t.sub}</span>}
          <ChangeView c={t.change} href={p.changeHref} />
          <span className={s.tileArt}>
            {t.series !== undefined && t.series.length > 1 && (
              t.zero === true ? <ZeroBars series={t.series} />
                : <Sparkline series={t.series}
                  {...(t.compare === undefined ? {}
                    : { compare: t.compare })} />
            )}
            {t.meter !== undefined && <Meter {...t.meter} />}
          </span>
        </span>
      )} />
  );
}

/**
 * Four to six tiles above a dashboard's table (Visual v2: StatTiles on
 * a row, a 2 by 2 grid on phone). A tile with a destination is a link;
 * one with a working keeps its figure as a button and its label links.
 */
export function Tiles(p: { tiles: TileModel[]; label: string;
  /** The working behind a tile's figure, by tile id. */
  explain?: Readonly<Record<string, Explanation | undefined>>;
  /** Where a change against last month is explained; a tile that is
   * a whole link keeps its change as text (no link in a link). */
  changeHref?: string }) {
  // The tiles rise in once per route, 40 ms apart; movement only, so
  // their figures read at full contrast from the first frame.
  const list = useRef<HTMLUListElement>(null);
  useEntrance(list, ":scope > li", { scope: "tiles", fade: false });
  return (
    <ul className={s.tiles} aria-label={p.label} ref={list}>
      {p.tiles.map((t) => {
        const why = p.explain?.[t.id];
        return (
          <li key={t.id} className={s.tile} data-tile={t.id}
            data-money={t.figure.kind === "money"}>
            {t.href === undefined ? (
              <Tile t={t} why={why} changeHref={p.changeHref} />
            ) : why !== undefined ? (
              <Tile t={t} why={why} labelHref={t.href}
                changeHref={p.changeHref} />
            ) : (
              <Tile t={t} href={t.href} />
            )}
          </li>
        );
      })}
    </ul>
  );
}
