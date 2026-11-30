import { hrefOf } from "../demo/route";
import type { Lang } from "../i18n/types";
import { bizAreas, bizDef, bizFor, isBiz } from "./biz";
import { areasFor, countOf, panelOf, routeOf, WORD_ORDER } from "./registry";
import type { Viewer } from "./seats";
import { shortOf } from "./short";
import type { Area, BizId, IndexId, NavCtx, SectionId } from "./types";
import type { T } from "../i18n/t";

/**
 * The data behind the section index sheet ("All pages"): for one
 * section, its groups with live counts. Pure, so it is tested without
 * a browser. Every reachable area appears in exactly one section's
 * index (an area whose group the section does not name sits under a
 * trailing "more" group), so nothing is ever unreachable from here.
 */
export interface IndexRow {
  area: Area;
  label: string;
  count: number | null;
  href: string;
}

export interface IndexGroup {
  id: string;
  label: string;
  rows: IndexRow[];
}

/** The sections that have at least one reachable area, in rail order. */
export function indexSections(who: Viewer): SectionId[] {
  return WORD_ORDER.filter((s) => areasFor(who, s).length > 0);
}

/** The pills of the index sheet: the sections, then the businesses
 * (Finance, Sales, Purchase, Stock) this seat has pages in. */
export function indexPills(who: Viewer): IndexId[] {
  return [...indexSections(who), ...bizFor(who)];
}

const rowOf = (a: Area, c: NavCtx, lang: Lang): IndexRow => {
  const r = routeOf(a, c);
  return { area: a, label: shortOf(a, lang), count: countOf(a, c),
    href: hrefOf(r.section, ...(r.rest ?? [])) };
};

const matches = (row: IndexRow, q: string): boolean => {
  if (q === "") return true;
  const hay = `${row.label} ${row.area.label.en} ${row.area.label.ar} ` +
    `${row.area.keywords ?? ""}`.toLowerCase();
  return q.split(/\s+/).every((w) => hay.toLowerCase().includes(w));
};

/** A business's groups: its pages, linked where they live. */
function bizGroups(who: Viewer, id: BizId,
  c: NavCtx, lang: Lang, t: T): IndexGroup[] {
  const list = bizAreas(who, id);
  return bizDef(id).groups.map((g) => ({ id: g.id, label: t(g.label),
    rows: list.filter((a) => g.has(a)).map((a) => rowOf(a, c, lang)) }))
    .filter((g) => g.rows.length > 0);
}

export function indexGroups(who: Viewer, section: IndexId, c: NavCtx,
  lang: Lang, more: string, query = "", t?: T): IndexGroup[] {
  const q = query.trim().toLowerCase();
  if (isBiz(section)) {
    if (t === undefined) return [];
    return bizGroups(who, section, c, lang, t).map((g) => ({ ...g,
      rows: g.rows.filter((r) => matches(r, q)) }))
      .filter((g) => g.rows.length > 0);
  }
  const placed = new Set<string>();
  const groups: IndexGroup[] = panelOf(who, section).map((g) => {
    g.areas.forEach((a) => placed.add(a.id));
    return { id: g.group.id, label: g.group.label[lang],
      rows: g.areas.map((a) => rowOf(a, c, lang)) };
  });
  const rest = areasFor(who, section).filter((a) => !placed.has(a.id));
  if (rest.length > 0) {
    groups.push({ id: "more", label: more,
      rows: rest.map((a) => rowOf(a, c, lang)) });
  }
  return groups.map((g) => ({ ...g, rows: g.rows.filter((r) =>
    matches(r, q)) })).filter((g) => g.rows.length > 0);
}

/** Every area id the index of `who` lists (the reachability proof). */
export function indexedIds(who: Viewer, c: NavCtx, lang: Lang): Set<string> {
  const ids = new Set<string>();
  for (const s of indexSections(who)) {
    for (const g of indexGroups(who, s, c, lang, "more")) {
      g.rows.forEach((r) => ids.add(r.area.id));
    }
  }
  return ids;
}
