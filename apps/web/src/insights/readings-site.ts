import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { SiteCalc } from "./calc-site";
import { say, type WordKey } from "./words";

/**
 * The plain sentences of the website module: one per card, in the
 * reader's language. A sentence is left out when its figure is not
 * computed. Each sentence has a stable id, which the explain drawer
 * uses (explain-site.ts).
 */
export interface Reading { id: "source" | "page" | "trend" | "device";
  text: string }

/** A page path as a name: "/" is Home, "/careers/hr-officer" is
 * "Hr officer". */
export function pageName(path: string, lang: Lang): string {
  const last = path.split("/").filter((x) => x !== "").pop();
  if (last === undefined) return say(lang, "ws.page.home");
  const words = last.replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const pctOf = (r: number, lang: Lang): string =>
  `${formatNumber(Math.round(Math.abs(r) * 100), lang)}%`;

export function readingsOf(site: SiteCalc, lang: Lang): Reading[] {
  if (site.empty || site.visits <= 0) return [];
  const out: Reading[] = [];
  const src = site.sources[0];
  if (src !== undefined) {
    out.push({ id: "source", text: say(lang, "ws.read.source", {
      source: say(lang, `s.${src.key}` as WordKey),
      share: pctOf(src.share, lang) }) });
  }
  const pg = site.pages[0];
  if (pg !== undefined) {
    out.push({ id: "page", text: say(lang, "ws.read.page", {
      page: pageName(pg.key, lang),
      n: formatNumber(pg.count, lang) }) });
  }
  const [what, r] = site.trend.applications !== null
    ? ["apps", site.trend.applications] as const
    : ["visits", site.trend.visits] as const;
  if (r !== null) {
    const dir = Math.round(Math.abs(r) * 100) === 0 ? "flat"
      : r > 0 ? "up" : "down";
    out.push({ id: "trend", text: say(lang,
      `ws.read.${what}.${dir}` as WordKey, { pct: pctOf(r, lang) }) });
  }
  const dev = site.devices[0];
  if (dev !== undefined && dev.share > 0.5) {
    const k = `ws.dev.${dev.key}` as WordKey;
    const known = dev.key === "mobile" || dev.key === "desktop" ||
      dev.key === "tablet";
    out.push({ id: "device", text: say(lang, "ws.read.device",
      { device: known ? say(lang, k) : dev.key }) });
  }
  return out;
}

/** The sentences alone: omitted ones are absent. */
export const siteReadings = (site: SiteCalc, lang: Lang): string[] =>
  readingsOf(site, lang).map((x) => x.text);
