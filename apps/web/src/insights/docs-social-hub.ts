import type { Fils } from "@payroll/engine";
import { formatCount, formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import type { PdfCell, PdfDoc, PdfSection } from "../pdf/types";
import type { Facts } from "./docs";
import type { Hub, PlatformHub } from "./calc-hub";
import { pct } from "./explain";
import type { Platform } from "./model";
import { platformReading, readingsOf } from "./readings";
import { postNameIn, seedNameIn } from "./seed-names";
import { say } from "./words";
import type { WordKey } from "./words";

/**
 * The social module's report as data (PDF, CSV and Excel from the same
 * document), in the reader's language, on the shared letterhead path.
 * One platform when `platform` is given, else every platform. The spend
 * column is cut for a seat without the spend right.
 */
const KINDS = ["likes", "comments", "shares", "saves", "clicks"] as const;

type Figs = Omit<PlatformHub, "platform" | "bestPost"> & {
  bestPost: { post: string; date: string; engagements: number;
    reach: number } | null };

const t = (lang: Lang, k: string,
  v: Record<string, string | number> = {}): string =>
  say(lang, k as WordKey, v);
const num = (v: number, lang: Lang): string => formatNumber(v, lang);

/** "Around 19:00", or the plain no-data line. */
export const hourText = (h: number | null, lang: Lang): string =>
  h === null ? t(lang, "sh.none")
    : t(lang, "sh.around", { hour: `${String(h).padStart(2, "0")}:00` });

/** A split figure: the number, or "Not given" (never 0) when the
 * platform has no split. */
export const splitCell = (f: Figs, k: (typeof KINDS)[number],
  lang: Lang, compact = false): string =>
  f.breakdown === null ? t(lang, "sh.notGiven")
    : compact ? formatCount(f.breakdown[k], lang)
      : num(f.breakdown[k], lang);

export function socialHubDoc(hub: Hub, f: Facts, platform?: Platform)
  : PdfDoc {
  const { lang } = f;
  const spend = f.spend !== false;
  const name = (p: string): string => t(lang, `p.${p}`);
  const one = platform === undefined ? null
    : hub.platforms.find((x) => x.platform === platform) ?? null;
  const lines: { label: string; f: Figs }[] = one !== null
    ? [{ label: name(one.platform), f: one }]
    : [...hub.platforms.map((p) => ({ label: name(p.platform), f: p })),
      { label: t(lang, "sh.total"), f: hub.total }];
  const money = (v: number): PdfCell => ({ fils: BigInt(v) as Fils });
  const head = [t(lang, "f.platform"), t(lang, "f.followers"),
    t(lang, "sh.growthRate"), t(lang, "f.reach"),
    t(lang, "f.engagements"), t(lang, "f.rate"),
    ...(spend ? [t(lang, "f.spend")] : [])];
  const row = (x: { label: string; f: Figs }): PdfCell[] => [x.label,
    x.f.followers === null ? "" : num(x.f.followers, lang),
    x.f.followerGrowth === null ? "" : pct(x.f.followerGrowth, lang),
    num(x.f.reach, lang), num(x.f.engagements, lang),
    pct(x.f.rate, lang), ...(spend ? [money(x.f.spendFils)] : [])];
  const best = one !== null ? one.bestPost : hub.total.bestPost;
  const readings = one !== null
    ? [platformReading(one, hub, lang) ?? ""].filter((x) => x !== "")
    : readingsOf(hub, lang);
  const sections: PdfSection[] = [
    { heading: t(lang, "sh.keyFigures"), table: { columns: head,
      rows: lines.map(row),
      ...(spend ? { money: [6] } : {}) } },
    { heading: t(lang, "sh.split"), table: {
      columns: [t(lang, "f.platform"),
        ...KINDS.map((k) => t(lang, `sh.${k}`))],
      rows: lines.map((x) => [x.label,
        ...KINDS.map((k) => splitCell(x.f, k, lang))]) } },
    { heading: t(lang, "sh.bestPost"), paragraphs: [best === null
      ? t(lang, "sh.none") : t(lang, "sh.bestPostLine", {
        post: postNameIn(best.post, lang),
        date: best.date, n: num(best.engagements, lang) }),
    `${t(lang, "sh.bestHour")}: ${hourText(
      one !== null ? one.bestHour : hub.total.bestHour, lang)}`] },
    { heading: t(lang, "sh.readings"),
      paragraphs: readings.length === 0 ? [t(lang, "sh.none")]
        : readings }];
  return { kind: "report", lang, landscape: true,
    title: one === null ? t(lang, "sh.pdfTitle")
      : t(lang, "sh.pdfPlatform", { platform: name(one.platform) }),
    subtitle: t(lang, "d.rule"),
    meta: [[t(lang, "d.source"), f.demo ? t(lang, "d.demo") +
      ` (${f.source})` : f.source], [t(lang, "d.owner"),
    seedNameIn(f.owner, lang)],
    [t(lang, "d.period"), `${hub.from} / ${hub.to}`]],
    sections };
}
