import { SEED_BY, SEED_ON } from "./seed-const";
import { formatDate } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { PdfDoc } from "../pdf/types";
import { calcSocial, calcWebsite } from "./calc";
import type { Loaded } from "./data";
import { socialDoc, websiteDoc } from "./docs";
import { analysisDoc } from "./docs-deep";
import type { SocRow, WebRow } from "./model";
import { decodeParams, encodeParams, type Params } from "./params";
import { seedNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * Saved views: a named page with its settings (the route params), kept
 * for the person who saved it and, when they choose, shared with every
 * seat that may open Insights. An append-only log: save, rename, share
 * (a toggle) and delete. A refused step returns the state as it was, so
 * it writes no audit line. Pure: no clock, no screen, no network.
 */
export const VIEW_PAGES = ["website", "social", "analysis/acquisition",
  "analysis/campaigns", "analysis/funnel", "analysis/content",
  "analysis/compare"] as const;
export type ViewPage = (typeof VIEW_PAGES)[number];

export const MAX_VIEWS = 25;
export const MAX_NAME = 60;
export const PERIODS = ["all", "4w", "lw"] as const;
export type Period = (typeof PERIODS)[number];

export type ViewDraft =
  | { kind: "save"; name: string; page: string; params: Params }
  | { kind: "rename"; ref: number; name: string }
  | { kind: "share"; ref: number }
  /** `gm`: the General manager may delete any view. */
  | { kind: "delete"; ref: number; gm?: boolean };

export type ViewEvent = ViewDraft & { seq: number; by: string; on: string };

export interface ViewsSlice { insViews: ViewEvent[]; insViewsNext: number }
const SEED_VIEWS: readonly [string, string, Params][] = [
  ["Website, last four weeks", "website", { pd: "4w" }],
  ["Where visitors come from", "analysis/acquisition", { pd: "4w" }],
  ["Social, last four weeks against the four before",
    "analysis/compare", { pd: "4w" }]];
/** Three saved views, shared, set up for the demo. */
export const VIEWS_INITIAL: ViewsSlice = {
  insViews: [
    ...SEED_VIEWS.map(([name, page, params], i): ViewEvent => ({
      kind: "save", name, page, params, seq: i + 1, by: SEED_BY,
      on: SEED_ON })),
    ...SEED_VIEWS.map((_v, i): ViewEvent => ({ kind: "share",
      ref: i + 1, seq: i + 4, by: SEED_BY, on: SEED_ON }))],
  insViewsNext: 7 };

export type ViewsAction = { type: "insights-views";
  event: ViewDraft & { by: string; on: string } };
export const VIEWS_ACTIONS = ["insights-views"] as const;

export interface SavedView {
  seq: number;
  name: string;
  page: string;
  params: Params;
  shared: boolean;
  by: string;
  on: string;
}

/** Why a step is refused: a stable code, never a sentence. */
export type ViewWhy =
  | "INS_VIEW_NAME_EMPTY" | "INS_VIEW_NAME_LONG" | "INS_VIEW_NAME_UNSAFE"
  | "INS_VIEW_NAME_DUPLICATE" | "INS_VIEW_PAGE_UNKNOWN"
  | "INS_VIEW_LIMIT" | "INS_VIEW_NOT_FOUND" | "INS_VIEW_NOT_OWNER";

export const VIEW_WHYS: readonly ViewWhy[] = ["INS_VIEW_NAME_EMPTY",
  "INS_VIEW_NAME_LONG", "INS_VIEW_NAME_UNSAFE", "INS_VIEW_NAME_DUPLICATE",
  "INS_VIEW_PAGE_UNKNOWN", "INS_VIEW_LIMIT", "INS_VIEW_NOT_FOUND",
  "INS_VIEW_NOT_OWNER"];

/** The views in force: saves, with later renames and shares, minus the
 * deleted. In the order they were saved. */
export function viewsOf(log: readonly ViewEvent[]): SavedView[] {
  const out = new Map<number, SavedView>();
  for (const e of log) {
    if (e.kind === "save") {
      out.set(e.seq, { seq: e.seq, name: e.name, page: e.page,
        params: e.params, shared: false, by: e.by, on: e.on });
      continue;
    }
    const v = out.get(e.ref);
    if (v === undefined) continue;
    if (e.kind === "rename") out.set(e.ref, { ...v, name: e.name });
    else if (e.kind === "share") out.set(e.ref, { ...v,
      shared: !v.shared });
    else out.delete(e.ref);
  }
  return [...out.values()];
}

/** What a person sees: their own views plus every shared one. */
export const visibleTo = (views: readonly SavedView[], me: string)
  : SavedView[] => views.filter((v) => v.by === me || v.shared);

export const isPage = (p: string): p is ViewPage =>
  (VIEW_PAGES as readonly string[]).includes(p);

const UNSAFE_START = /^[=+\-@,]/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

function nameWhy(name: string): ViewWhy | null {
  if (name === "") return "INS_VIEW_NAME_EMPTY";
  if (name.length > MAX_NAME) return "INS_VIEW_NAME_LONG";
  if (UNSAFE_START.test(name) || CONTROL.test(name)) {
    return "INS_VIEW_NAME_UNSAFE";
  }
  return null;
}

const same = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export function whyNot(log: readonly ViewEvent[],
  e: ViewDraft & { by: string }): ViewWhy | null {
  const views = viewsOf(log);
  switch (e.kind) {
    case "save": {
      const name = e.name.trim();
      const bad = nameWhy(name);
      if (bad !== null) return bad;
      if (!isPage(e.page)) return "INS_VIEW_PAGE_UNKNOWN";
      const mine = views.filter((v) => v.by === e.by);
      if (mine.some((v) => same(v.name, name))) {
        return "INS_VIEW_NAME_DUPLICATE";
      }
      return mine.length >= MAX_VIEWS ? "INS_VIEW_LIMIT" : null;
    }
    case "rename": {
      const v = views.find((x) => x.seq === e.ref);
      if (v === undefined) return "INS_VIEW_NOT_FOUND";
      if (v.by !== e.by) return "INS_VIEW_NOT_OWNER";
      const name = e.name.trim();
      const bad = nameWhy(name);
      if (bad !== null) return bad;
      return views.some((x) => x.by === v.by && x.seq !== v.seq &&
        same(x.name, name)) ? "INS_VIEW_NAME_DUPLICATE" : null;
    }
    case "share": {
      const v = views.find((x) => x.seq === e.ref);
      if (v === undefined) return "INS_VIEW_NOT_FOUND";
      return v.by === e.by ? null : "INS_VIEW_NOT_OWNER";
    }
    case "delete": {
      const v = views.find((x) => x.seq === e.ref);
      if (v === undefined) return "INS_VIEW_NOT_FOUND";
      return v.by === e.by || e.gm === true ? null : "INS_VIEW_NOT_OWNER";
    }
  }
}

export function reduceViews<S extends ViewsSlice>(s: S, a: ViewsAction)
  : S {
  if (whyNot(s.insViews, a.event) !== null) return s;
  const e = a.event;
  const clean: ViewDraft & { by: string; on: string } = e.kind === "save"
    ? { ...e, name: e.name.trim(),
      params: decodeParams(encodeParams(e.params)) }
    : e.kind === "rename" ? { ...e, name: e.name.trim() } : e;
  return { ...s, insViews: [...s.insViews,
    { ...clean, seq: s.insViewsNext } as ViewEvent],
  insViewsNext: s.insViewsNext + 1 };
}

// ---- the period setting of the website and social pages ----

const DAY = 86400000;
const stamp = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)),
  Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));

export const periodOf = (p: string | undefined): Period =>
  (PERIODS as readonly string[]).includes(p ?? "") ? p as Period : "all";

/** The rows inside a period, anchored on the last day with data: the
 * last 7 days, or the last 28. "all" returns the very same rows. */
export function inPeriod<R extends { date: string }>(rows: R[],
  pd: Period): R[] {
  if (pd === "all" || rows.length === 0) return rows;
  let last = rows[0]!.date;
  for (const r of rows) if (r.date > last) last = r.date;
  const from = stamp(last) - ((pd === "lw" ? 7 : 28) - 1) * DAY;
  return rows.filter((r) => stamp(r.date) >= from);
}

// ---- words about a view ----

const pageKey = (page: string): WordKey =>
  `v.pg.${page.replace("/", ".")}` as WordKey;

export const pageTitle = (lang: Lang, page: string): string =>
  isPage(page) ? say(lang, pageKey(page)) : page;

/** A view's settings in words ("Last 4 weeks"). */
export function settingsText(lang: Lang, params: Params): string {
  const parts = Object.keys(params).sort().map((k) => {
    const v = params[k] ?? "";
    if (k === "pd") return say(lang, `v.pd.${periodOf(v)}` as WordKey);
    return say(lang, "v.set.kv", { key: k, value: v });
  });
  return parts.length === 0 ? say(lang, "v.set.none") : parts.join(", ");
}

/** The route rest of a view: page, then the encoded params. */
export function restOf(v: { page: string; params: Params }): string[] {
  const enc = encodeParams(v.params);
  return [...v.page.split("/"), ...(enc === "" ? [] : [enc])];
}

// ---- the PDFs ----

export interface DocCtx {
  lang: Lang;
  web: Loaded<WebRow> | null;
  soc: Loaded<SocRow> | null;
  /** False: the seat has no spend right, so no spend column. */
  spend?: boolean;
}

const sourceOf = (lang: Lang, d: Loaded<unknown>): string =>
  d.origin === "demo" ? say(lang, "r.src.demo")
    : say(lang, "r.src.csv", { label: d.label });

/** A saved view as the report its page shows (throws when there is no
 * data for it, or when the analysis report is not available). */
export function viewDoc(v: SavedView, c: DocCtx): PdfDoc {
  const { lang } = c;
  const pd = periodOf(v.params["pd"]);
  const facts = (d: Loaded<unknown>) => ({ lang, source: sourceOf(lang, d),
    owner: d.owner, demo: d.origin === "demo",
    spend: c.spend !== false });
  if (v.page === "website" && c.web !== null) {
    return websiteDoc(calcWebsite(inPeriod(c.web.rows, pd)),
      facts(c.web));
  }
  if (v.page === "social" && c.soc !== null) {
    return socialDoc(calcSocial(inPeriod(c.soc.rows, pd)), facts(c.soc));
  }
  const any = c.web ?? c.soc;
  if (v.page.startsWith("analysis/") && any !== null) {
    return analysisDoc(v.page.slice(9), v.params,
      { web: (c.web?.rows ?? []) as never[],
        soc: (c.soc?.rows ?? []) as never[] }, facts(any));
  }
  throw new Error("INS_NO_DATA");
}

/** The list of every view a person can see, on the letterhead. */
export function listDoc(views: readonly SavedView[],
  c: { lang: Lang; who: (id: string) => string }): PdfDoc {
  const { lang } = c;
  const t = (k: WordKey): string => say(lang, k);
  return { kind: "report", lang, landscape: true,
    title: t("v.doc.title"), subtitle: t("d.rule"),
    meta: [[t("v.doc.count"), views.length]],
    sections: [views.length === 0
      ? { paragraphs: [t("v.none")] }
      : { table: { columns: [t("v.col.name"), t("v.col.page"),
        t("v.col.settings"), t("v.doc.owner"), t("v.doc.saved"),
        t("v.doc.shared")],
      rows: views.map((v) => [seedNameIn(v.name, lang), pageTitle(lang, v.page),
        settingsText(lang, v.params), c.who(v.by),
        formatDate(v.on, lang),
        t(v.shared ? "v.doc.yes" : "v.doc.no")]) } }] };
}
