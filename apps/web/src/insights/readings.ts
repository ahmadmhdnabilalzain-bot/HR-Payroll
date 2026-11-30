import { formatNumber } from "../i18n/format";
import type { Lang } from "../i18n/types";
import { BREAKDOWN_KINDS, platformOf, type BreakdownKind, type Hub,
  type PlatformHub } from "./calc-hub";
import { say, type WordKey } from "./words";

/**
 * One plain sentence per figure for the cards, built only from the hub's
 * figures and the words. A figure that is not computed gives no sentence
 * (never a wrong one). Every figure is a total of the rows given: the
 * sentences never say the data is live. Percentages are whole numbers.
 */
export interface Reading {
  /** Which figure it reads, for its explain drawer (see explain-hub). */
  id: string;
  text: string;
}

const whole = (r: number): number => Math.round(Math.abs(r) * 100);
const num = (n: number, lang: Lang): string => formatNumber(n, lang);
const name = (p: string, lang: Lang): string => say(lang,
  `p.${p}` as WordKey);
const hourText = (h: number): string => `${String(h).padStart(2, "0")}:00`;

function engaged(h: Hub, lang: Lang): Reading | null {
  const p = h.mostEngaged;
  if (p === null) return null;
  const t = platformOf(h, p)?.trend ?? null;
  const platform = name(p, lang);
  const n = t === null ? 0 : whole(t);
  const key: WordKey = t === null ? "h.r.engaged.none"
    : n === 0 ? "h.r.engaged.level"
      : t > 0 ? "h.r.engaged.up" : "h.r.engaged.down";
  return { id: "most-engaged", text: say(lang, key,
    { platform, n: num(n, lang) }) };
}

function followers(h: Hub, lang: Lang): Reading | null {
  const c = h.total.followerChange;
  if (c === null) return null;
  const id = "growth";
  if (c === 0) return { id, text: say(lang, "h.r.same") };
  const sign = c > 0 ? 1 : -1;
  const moved = h.platforms.filter((p) => p.followerChange !== null &&
    p.followerChange * sign > 0);
  const top = Math.max(...moved.map((p) => (p.followerChange ?? 0) * sign));
  const lead = moved.filter((p) => (p.followerChange ?? 0) * sign === top);
  const only = lead.length === 1 ? lead[0] : undefined;
  const n = num(Math.abs(c), lang);
  const all: WordKey = c > 0 ? "h.r.gainAll" : "h.r.loseAll";
  const one: WordKey = c > 0 ? "h.r.gain" : "h.r.lose";
  return { id, text: only === undefined ? say(lang, all, { n })
    : say(lang, one, { n, platform: name(only.platform, lang) }) };
}

function post(h: Hub, lang: Lang): Reading | null {
  const b = h.total.bestPost;
  if (b === null) return null;
  return { id: "best-post", text: say(lang, "h.r.post", { post: b.post,
    platform: name(b.platform, lang), n: num(b.engagements, lang) }) };
}

function hour(h: Hub, lang: Lang): Reading | null {
  const x = h.total.bestHour;
  return x === null ? null : { id: "best-hour",
    text: say(lang, "h.r.hour", { hour: hourText(x) }) };
}

function reach(h: Hub, lang: Lang): Reading | null {
  const top = h.platforms[0];
  const next = h.platforms[1];
  if (top === undefined || top.reach <= 0) return null;
  if (next !== undefined && next.reach === top.reach) return null;
  return { id: "reach", text: say(lang, "h.r.reach",
    { platform: name(top.platform, lang) }) };
}

function active(h: Hub, lang: Lang): Reading | null {
  const p = h.mostActive === null ? null : platformOf(h, h.mostActive);
  if (p === null) return null;
  return { id: "most-active", text: say(lang, "h.r.active",
    { platform: name(p.platform, lang), n: num(p.posts, lang) }) };
}

/** The sentences of the main dashboard, each with the id of the figure
 * it reads; empty when there is no data. */
export function readingEntries(h: Hub, lang: Lang): Reading[] {
  if (h.empty) return [];
  return [engaged(h, lang), followers(h, lang), post(h, lang),
    hour(h, lang), reach(h, lang), active(h, lang)]
    .filter((r): r is Reading => r !== null);
}

export const readingsOf = (h: Hub, lang: Lang): string[] =>
  readingEntries(h, lang).map((r) => r.text);

const KIND_KEY: Record<BreakdownKind, WordKey> = {
  likes: "h.kind.likes", comments: "h.kind.comments",
  shares: "h.kind.shares", saves: "h.kind.saves", clicks: "h.kind.clicks" };

/** The commonest kind of engagement and its share of engagements; null
 * when there is no split or it does not fit inside the engagements. */
export function topKind(p: PlatformHub):
  { kind: BreakdownKind; share: number } | null {
  const b = p.breakdown;
  if (b === null || p.engagements <= 0) return null;
  let best: BreakdownKind = BREAKDOWN_KINDS[0];
  for (const k of BREAKDOWN_KINDS) if (b[k] > b[best]) best = k;
  if (b[best] <= 0 || b[best] > p.engagements) return null;
  return { kind: best, share: b[best] / p.engagements };
}

/** One sentence for a platform's own page, or null when nothing in it
 * can be worked out. */
export function platformReading(p: PlatformHub, _hub: Hub, lang: Lang)
  : string | null {
  const platform = name(p.platform, lang);
  const g = p.followerGrowth;
  let a: string | null = null;
  if (g !== null) {
    const n = whole(g);
    const key: WordKey = n === 0 ? "h.p.level"
      : g > 0 ? "h.p.up" : "h.p.down";
    a = say(lang, key, { platform, n: num(n, lang) });
  }
  const k = topKind(p);
  const kind = k === null ? null : say(lang, KIND_KEY[k.kind]);
  const share = k === null ? "" : num(whole(k.share), lang);
  if (a !== null && kind !== null) {
    return say(lang, "h.p.both", { a, b: say(lang, "h.p.kind",
      { n: share, kind }) });
  }
  if (a !== null) return say(lang, "h.p.one", { a });
  if (kind !== null) return say(lang, "h.p.kindOnly",
    { platform, n: share, kind });
  return null;
}
