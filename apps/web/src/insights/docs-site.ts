import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { PdfDoc } from "../pdf/types";
import type { SiteCalc } from "./calc-site";
import type { Facts } from "./docs";
import { pct } from "./explain";
import { siteReadings } from "./readings-site";
import { seedNameIn } from "./seed-names";
import { say, type WordKey } from "./words";

/**
 * The website module's report as data (the same PdfDoc feeds the PDF
 * and the CSV), in the reader's language. Demo data says so in the
 * first lines. Applications that are not given read "Not given".
 */
const n = (v: number, lang: Lang): string => formatNumber(v, lang);
const apps = (v: number | null, lang: Lang): string =>
  v === null ? say(lang, "ws.notGiven") : n(v, lang);
const move = (r: number | null, lang: Lang): string => r === null
  ? say(lang, "ws.noEarlier")
  : `${r > 0 ? "+" : r < 0 ? "−" : ""}${pct(Math.abs(r), lang)}`;

export function siteDoc(c: SiteCalc, f: Facts): PdfDoc {
  const { lang } = f;
  const t = (k: WordKey): string => say(lang, k);
  const src = (k: string): string => say(lang, `s.${k}` as WordKey);
  const readings = siteReadings(c, lang);
  return { kind: "report", lang, title: t("d.titleWeb"),
    subtitle: t("d.rule"),
    meta: [[t("d.source"), f.demo ? `${t("d.demo")} (${f.source})`
      : f.source], [t("d.owner"), seedNameIn(f.owner, lang)],
    [t("d.period"), `${c.from} / ${c.to}`], [t("d.rows"), n(c.rows, lang)],
    [t("f.visits"), n(c.visits, lang)],
    [t("f.unique"), n(c.unique, lang)],
    [t("ws.apps"), apps(c.applications, lang)]],
    sections: [
      { heading: t("ws.doc.key"), kvs: [
        [t("f.visits"), n(c.visits, lang)],
        [t("f.unique"), n(c.unique, lang)],
        [t("ws.apps"), apps(c.applications, lang)],
        [t("ws.rate"), c.applicationsRate === null ? t("ws.notGiven")
          : pct(c.applicationsRate, lang)],
        [t("ws.change.visits"), move(c.trend.visits, lang)],
        [t("ws.change"), c.applications === null ? t("ws.notGiven")
          : move(c.trend.applications, lang)]] },
      { heading: t("f.sources"), table: { columns: [t("f.source"),
        t("f.visits"), t("f.share"), t("ws.apps")],
      rows: c.sources.map((x) => [src(x.key), n(x.count, lang),
        pct(x.share, lang), apps(x.applications, lang)]) } },
      { heading: t("f.pages"), table: { columns: [t("f.page"),
        t("f.visits"), t("f.share"), t("ws.apps")],
      rows: c.pages.map((x) => [x.key, n(x.count, lang),
        pct(x.share, lang), apps(x.applications, lang)]) } },
      { heading: t("ws.conv.title"), table: { columns: [t("f.page"),
        t("ws.apps"), t("ws.rate")],
      rows: c.topConverting.map((x) => [x.key, apps(x.applications, lang),
        pct(x.rate, lang)]) },
      paragraphs: c.applications === null ? [t("ws.conv.none")] : [] },
      { heading: t("ws.doc.readings"), paragraphs: readings } ] };
}
