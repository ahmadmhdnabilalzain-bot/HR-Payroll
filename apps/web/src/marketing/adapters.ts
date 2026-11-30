import { PLATFORMS, type Platform } from "./model";
import { addDays, hash } from "./util";

/**
 * Performance adapters (LEDGER 24ea, the three categories): (1) digital
 * social media, (2) digital marketing including search (SEO) and the
 * website, (3) how AI assistants and agents find, read and cite the
 * company (often called generative or answer engine optimisation).
 *
 * EVERY adapter here is a DEMO adapter. Its readings are made up from a
 * fixed formula so the screens can be shown and tested: nothing is
 * fetched, nobody's account is read, no credential or token is asked
 * for or stored, and no live figure is implied. A real adapter would
 * implement `PerfAdapter` with mode "live" behind the same port; the
 * screens would not change. Pure: no clock (the day is passed in), no
 * network, no module state.
 */
export type PerfCategory = "social" | "search" | "ai";

export interface PerfAdapter {
  id: string;
  category: PerfCategory;
  /** "demo" is the only mode built; "live" is the later one. */
  mode: "demo" | "live";
  label: string;
  labelAr: string;
  /** Which family of readings it gives. */
  family: "social" | "site" | "seo" | "ai-answers" | "ai-ready";
  platform?: Platform;
}

const AR_NAME: Record<Platform, string> = {
  instagram: "إنستغرام", facebook: "فيسبوك", x: "إكس",
  tiktok: "تيك توك", snapchat: "سناب شات", youtube: "يوتيوب",
  linkedin: "لينكدإن" };
const EN_NAME: Record<Platform, string> = {
  instagram: "Instagram", facebook: "Facebook", x: "X", tiktok: "TikTok",
  snapchat: "Snapchat", youtube: "YouTube", linkedin: "LinkedIn" };

export const PERF_ADAPTERS: readonly PerfAdapter[] = [
  ...PLATFORMS.map((p): PerfAdapter => ({ id: `demo-${p}`,
    category: "social", mode: "demo", label: EN_NAME[p],
    labelAr: AR_NAME[p], family: "social", platform: p })),
  { id: "demo-site", category: "search", mode: "demo",
    label: "Website", labelAr: "الموقع الإلكتروني", family: "site" },
  { id: "demo-seo", category: "search", mode: "demo",
    label: "Search visibility", labelAr: "الظهور في البحث",
    family: "seo" },
  { id: "demo-ai-answers", category: "ai", mode: "demo",
    label: "AI answers check", labelAr: "فحص إجابات الذكاء الاصطناعي",
    family: "ai-answers" },
  { id: "demo-ai-ready", category: "ai", mode: "demo",
    label: "AI readiness check", labelAr: "فحص الجاهزية للذكاء الاصطناعي",
    family: "ai-ready" },
];

export const adapterOf = (id: string): PerfAdapter | undefined =>
  PERF_ADAPTERS.find((a) => a.id === id);

export const adaptersOf = (c: PerfCategory): PerfAdapter[] =>
  PERF_ADAPTERS.filter((a) => a.category === c);

export interface PerfItem {
  id: string;
  label: string;
  labelAr: string;
  value: number;
  /** A second figure (an hour of day, a position in tenths...). */
  extra: number;
}

export interface PerfCheck {
  id: string;
  label: string;
  labelAr: string;
  pass: boolean;
}

export interface PerfReading {
  adapterId: string;
  /** The first day of each of the eight weeks, oldest first. */
  weeks: string[];
  /** Eight values per metric, oldest first. */
  series: Record<string, number[]>;
  items: PerfItem[];
  checks: PerfCheck[];
}

const WEEKS = 8;

const ITEMS: Record<PerfAdapter["family"], [string, string, string][]> = {
  social: [["post-1", "Business account walk-through",
    "شرح خطوات فتح حساب الأعمال"],
  ["post-2", "Questions our team hears most", "أكثر الأسئلة التي نسمعها"],
  ["post-3", "Meet the branch team", "تعرّف على فريق الفرع"]],
  site: [["home", "Home page", "الصفحة الرئيسية"],
    ["business", "Business accounts", "حسابات الأعمال"],
    ["cards", "Company cards", "بطاقات الشركات"],
    ["branches", "Branches and hours", "الفروع وساعات العمل"],
    ["events", "Events and webinars", "الفعاليات والندوات"]],
  seo: [["q-1", "business account for a small company",
    "حساب أعمال لشركة صغيرة"],
  ["q-2", "company card limits explained", "شرح حدود بطاقة الشركة"],
  ["q-3", "branch opening hours near me", "ساعات عمل الفروع القريبة مني"],
  ["q-4", "how to open a savings account", "كيف أفتح حساب توفير"]],
  "ai-answers": [["chat", "Chat assistants", "مساعدات المحادثة"],
    ["overview", "AI answers inside search", "إجابات الذكاء في البحث"],
    ["voice", "Voice assistants", "المساعدات الصوتية"],
    ["agents", "Task-doing AI agents", "وكلاء الذكاء الذين ينفذون المهام"]],
  "ai-ready": [],
};

const CHECKS: [string, string, string][] = [
  ["facts", "A plain page of business facts (name, services, hours)",
    "صفحة واضحة بحقائق العمل (الاسم والخدمات وساعات العمل)"],
  ["markup", "Structured data on key pages",
    "بيانات منظمة في الصفحات الرئيسية"],
  ["faq", "Questions and answers written in plain words",
    "أسئلة وأجوبة مكتوبة بلغة واضحة"],
  ["crawl", "Site rules let assistants read the public pages",
    "قواعد الموقع تسمح للمساعدات بقراءة الصفحات العامة"],
  ["fresh", "Hours, branches and contacts kept up to date",
    "ساعات العمل والفروع وبيانات الاتصال محدّثة"],
  ["names", "The company name written the same way everywhere",
    "اسم الشركة مكتوب بنفس الصيغة في كل مكان"],
  ["cite", "Other trusted sites mention and link to the company",
    "مواقع موثوقة أخرى تذكر الشركة وتربط بها"],
  ["arabic", "Key pages exist in Arabic and English",
    "الصفحات الرئيسية متوفرة بالعربية والإنجليزية"],
];

/** The weeks' first days, ending with the week of `asOf`. */
export function weekStarts(asOf: string): string[] {
  const out: string[] = [];
  for (let i = WEEKS - 1; i >= 0; i -= 1) out.push(addDays(asOf, -7 * i));
  return out;
}

const wave = (id: string, metric: string, base: number, spread: number):
  number[] => Array.from({ length: WEEKS }, (_, i) => {
  const h = hash(`${id}:${metric}:${i}`) % 1000;
  const trend = Math.round((base * i) / 40);
  return Math.max(0, base + trend + Math.round((h / 1000 - 0.5) * spread));
});

/**
 * The demo reading of one adapter. Same adapter and same day always
 * give the same figures. Nothing is fetched.
 */
export function readAdapter(id: string, asOf: string): PerfReading | null {
  const a = adapterOf(id);
  if (a === undefined) return null;
  const weeks = weekStarts(asOf);
  const b = (m: number): number => 40 + (hash(`${id}:b`) % m);
  const series: Record<string, number[]> = {};
  if (a.family === "social") {
    series.followers = wave(id, "followers", 1200 + b(3000), 60);
    series.reach = wave(id, "reach", 2000 + b(9000), 900);
    series.engagements = series.reach.map((r, i) =>
      Math.round(r * (0.03 + ((hash(`${id}:e${i}`) % 40) / 1000))));
    series.posts = wave(id, "posts", 3, 3).map((n) => Math.max(1, n));
  } else if (a.family === "site") {
    series.visits = wave(id, "visits", 900 + b(600), 220);
    series.unique = series.visits.map((v, i) => Math.round(v *
      (0.62 + (hash(`${id}:u${i}`) % 12) / 100)));
    series.signups = series.visits.map((v, i) => Math.round(v *
      (0.012 + (hash(`${id}:s${i}`) % 8) / 1000)));
  } else if (a.family === "seo") {
    series.impressions = wave(id, "impressions", 6000 + b(2000), 1500);
    series.clicks = series.impressions.map((v, i) => Math.round(v *
      (0.035 + (hash(`${id}:c${i}`) % 25) / 1000)));
    series.position = wave(id, "position", 95, 14).map((n) =>
      Math.max(10, n - 0));
  } else if (a.family === "ai-answers") {
    series.asked = wave(id, "asked", 40, 0).map(() => 40);
    series.named = series.asked.map((n, i) => Math.round(n *
      (0.18 + (hash(`${id}:n${i}`) % 22) / 100 + i / 80)));
    series.cited = series.named.map((n, i) => Math.round(n *
      (0.3 + (hash(`${id}:t${i}`) % 20) / 100)));
  }
  const items = ITEMS[a.family].map(([iid, en, ar], k): PerfItem => ({
    id: iid, label: en, labelAr: ar,
    value: 40 + (hash(`${id}:${iid}`) % 400) - k * 20,
    extra: a.family === "social" ? 8 + (hash(`${id}:${iid}:h`) % 13)
      : a.family === "seo" ? 20 + (hash(`${id}:${iid}:p`) % 80) : 0 }));
  items.sort((x, y) => y.value - x.value);
  const checks = a.family === "ai-ready" ? CHECKS.map(([cid, en, ar],
    k): PerfCheck => ({ id: cid, label: en, labelAr: ar,
    pass: (hash(`${id}:${cid}`) + k) % 3 !== 0 })) : [];
  return { adapterId: id, weeks, series, items, checks };
}

/** The sum of a metric over the last `n` weeks (default: all eight). */
export const total = (r: PerfReading, metric: string, n = WEEKS): number =>
  (r.series[metric] ?? []).slice(-n).reduce((a, x) => a + x, 0);

/** The last value of a metric. */
export const latest = (r: PerfReading, metric: string): number =>
  (r.series[metric] ?? []).at(-1) ?? 0;

/** Change from the first to the last week, in basis points; null when
 * the first week is zero (no sensible base). */
export function changeBp(r: PerfReading, metric: string): number | null {
  const s = r.series[metric] ?? [];
  const first = s[0] ?? 0;
  const last = s.at(-1) ?? 0;
  return first === 0 ? null : Math.round(((last - first) * 10000) / first);
}
