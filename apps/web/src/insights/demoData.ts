import type { SocRow, TrafficSource, WebRow } from "./model";

/**
 * The Demo source: fictional figures for a fictional company, made the
 * same every time (a small fixed generator, no clock, no network). It is
 * labelled as demo data wherever it feeds a screen or a file. Eight
 * whole weeks, Monday 31 August to Sunday 25 October 2026, two days before the
 * demo day (27 October).
 */
const START = Date.UTC(2026, 7, 31);
const DAYS = 56;

function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const isoOf = (day: number): string =>
  new Date(START + day * 86400000).toISOString().slice(0, 10);

const PAGES = ["/", "/careers", "/careers/hr-officer",
  "/careers/accountant", "/about", "/contact"];
const SRC: readonly [TrafficSource, number][] = [["search", 0.34],
  ["direct", 0.26], ["social", 0.2], ["referral", 0.1], ["email", 0.07],
  ["other", 0.03]];
const COUNTRY = ["AE", "AE", "AE", "SA", "EG", "IN"];

/** A second generator for the campaign and conversion columns, so the
 * first generator's figures (visits, pages) stay as they were. */
const campaignOf = (source: TrafficSource, k: number): string =>
  source === "email" ? "careers-newsletter"
    : source === "social" ? (k < 0.5 ? "linkedin-hiring" : "culture-week")
      : source === "search" && k < 0.3 ? "search-ads-careers" : "";

/** Website rows: each day, each source, one page, one device. */
export function demoWebsite(): WebRow[] {
  const rnd = seeded(2611);
  const extra = seeded(77);
  const rows: WebRow[] = [];
  for (let d = 0; d < DAYS; d++) {
    const growth = 1 + d / DAYS * 0.4;
    const weekend = d % 7 >= 5 ? 0.6 : 1;
    for (const [source, share] of SRC) {
      const visits = Math.round(300 * share * growth * weekend *
        (0.8 + rnd() * 0.4));
      const unique = Math.round(visits * (0.72 + rnd() * 0.12));
      const r = rnd();
      const device = r < 0.58 ? "mobile" : r < 0.95 ? "desktop" : "tablet";
      const page = PAGES[Math.floor(rnd() * PAGES.length)]!;
      const country = COUNTRY[Math.floor(rnd() * 6)]!;
      const k = extra();
      rows.push({ date: isoOf(d), source, page, visits, unique, device,
        country, campaign: campaignOf(source, k),
        conversions: page.startsWith("/careers/")
          ? Math.round(visits * 0.06 * (0.5 + k)) : 0 });
    }
  }
  return rows;
}

const TITLES: Record<string, string[]> = {
  linkedin: ["We are hiring in Dubai", "Our Emiratisation journey",
    "Life at the company", "Meet the finance team"],
  instagram: ["Office day in pictures", "Ramadan working hours",
    "Welcome our new colleagues"],
  x: ["Join our team", "A note on our new careers page"],
  tiktok: ["A day in the office"],
  snapchat: ["Behind the scenes"],
};

/** Social rows: a row per platform per week-day, a post on some days. */
export function demoSocial(): SocRow[] {
  const rnd = seeded(1104);
  const extra = seeded(91);
  const base: Record<string, number> = { linkedin: 4100, instagram: 2300,
    x: 980, tiktok: 640, snapchat: 410 };
  const rows: SocRow[] = [];
  const posted: Record<string, number> = {};
  for (let d = 0; d < DAYS; d++) {
    for (const p of Object.keys(base)) {
      base[p] = base[p]! + Math.round(rnd() * 9);
      const post = rnd() < 0.35;
      const reach = Math.round((post ? 3200 : 900) * (0.7 + rnd() * 0.8));
      const engagements = Math.round(reach * (0.02 + rnd() * 0.05));
      const titles = TITLES[p] ?? [];
      const n = posted[p] ?? 0;
      const title = post && n < titles.length ? titles[n]! : "";
      if (post) posted[p] = n + 1;
      rows.push({ date: isoOf(d), platform: p as SocRow["platform"],
        followers: base[p]!, posts: post ? 1 : 0, reach, engagements,
        post: title,
        spendFils: post && p === "instagram" ? 15000 : null,
        campaign: !post ? "" : p === "linkedin" || p === "x"
          ? "linkedin-hiring" : "culture-week",
        ...splitOf(engagements, post, extra) });
    }
  }
  return rows;
}

const HOURS = [9, 12, 13, 17, 19, 20];

/** Engagements split into kinds (they add up to the total), and the
 * hour a post went out. Uses its own generator so the figures above
 * keep the values they always had. */
function splitOf(total: number, post: boolean, k: () => number)
  : Pick<SocRow, "likes" | "comments" | "shares" | "saves" | "clicks"
    | "hour"> {
  const likes = Math.round(total * (0.56 + k() * 0.1));
  const comments = Math.round(total * (0.1 + k() * 0.04));
  const shares = Math.round(total * (0.08 + k() * 0.04));
  const saves = Math.round(total * (0.05 + k() * 0.03));
  const clicks = Math.max(0, total - likes - comments - shares - saves);
  const h = HOURS[Math.floor(k() * HOURS.length)] ?? 12;
  return { likes, comments, shares, saves, clicks,
    ...(post ? { hour: h } : {}) };
}

const MORE: Record<string, [number, number]> = { facebook: [5200, 3301],
  youtube: [1800, 4402] };

/** The sample rows of one platform, as a Demo connection delivers them. */
export function demoPlatform(p: SocRow["platform"]): SocRow[] {
  const more = MORE[p];
  if (more === undefined) {
    return demoSocial().filter((r) => r.platform === p);
  }
  const rnd = seeded(more[1]);
  const extra = seeded(more[1] + 1);
  let followers = more[0];
  const rows: SocRow[] = [];
  let n = 0;
  for (let d = 0; d < DAYS; d++) {
    followers += Math.round(rnd() * 12);
    const post = rnd() < 0.3;
    const reach = Math.round((post ? 4200 : 1100) * (0.7 + rnd() * 0.8));
    const engagements = Math.round(reach * (0.02 + rnd() * 0.05));
    if (post) n += 1;
    rows.push({ date: isoOf(d), platform: p, followers,
      posts: post ? 1 : 0, reach, engagements,
      post: post ? (p === "youtube" ? `Office tour part ${n}`
        : `Weekly update ${n}`) : "", spendFils: null,
      campaign: post ? "culture-week" : "",
      ...splitOf(engagements, post, extra) });
  }
  return rows;
}
