import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { candViews, intViews, isClosed, settingOf, type CandView }
  from "./log";
import { offerViews } from "./offers";

/**
 * Recruiting analytics: counts and averages of what people recorded.
 * Time to hire runs from the application to the day the offer was
 * accepted. Conversion counts people who reached a stage, so a person
 * who left after an interview still counts as having reached it. The
 * Emiratisation figures are headcount against the employer's own target
 * (a setting HR owns); no status word and no fine.
 */

const STAGES = ["applied", "screening", "interview", "offer", "hired"] as
  const;
type Reach = (typeof STAGES)[number];

const days = (a: string, b: string): number => Math.round(
  (Date.parse(b) - Date.parse(a)) / 86400000);

/** The furthest stage a candidate reached. */
export function reached(c: CandView, interviews: number,
  accepted: boolean): Reach {
  if (accepted || c.stageNow === "hired") return "hired";
  if (c.stageNow === "offer" || c.offerId !== null) return "offer";
  if (interviews > 0 || c.stageNow === "interview") return "interview";
  if (c.stageNow === "screening") return "screening";
  if (c.stageNow === "applied") return "applied";
  return "applied";
}

export interface Analytics {
  candidates: number;
  open: number;
  hires: { candId: string; name: string; title: string; days: number }[];
  avgDays: number | null;
  funnel: { stage: Reach; label: string; reached: number;
    /** Share of the stage before, in whole percent; null for the first. */
    ofPrev: number | null }[];
  sources: { source: string; candidates: number; interviewed: number;
    offers: number; hired: number }[];
  offers: { made: number; accepted: number; declined: number;
    waiting: number; rate: number | null };
  emiratisation: { headcount: number; uae: number; shareBps: number;
    targetBps: number; targetCount: number; short: number;
    pipeline: number; accepted: number; asOf: string };
  stageAges: { stage: string; label: string; n: number;
    avgDays: number | null; overTarget: number }[];
}

const LABEL: Record<Reach, string> = { applied: "Applied",
  screening: "Screening", interview: "Interview", offer: "Offer",
  hired: "Accepted" };

export function analyticsOf(d: DemoData, s: DemoState): Analytics {
  const cands = candViews(d, s);
  const ivs = intViews(d, s).filter((i) => i.status !== "cancelled");
  const offers = offerViews(d, s);
  const accepted = new Map(offers.filter((o) => o.state === "accepted")
    .map((o) => [o.candidateId, o]));
  const rows = cands.map((c) => ({ c, r: reached(c, ivs.filter((i) =>
    i.candidateId === c.id).length, accepted.has(c.id)) }));
  const idx = (r: Reach): number => STAGES.indexOf(r);
  const funnel = STAGES.map((stage, i) => {
    const n = rows.filter((x) => idx(x.r) >= i).length;
    const prev = i === 0 ? null : rows.filter((x) => idx(x.r) >= i - 1)
      .length;
    return { stage, label: LABEL[stage], reached: n,
      ofPrev: prev === null || prev === 0 ? null
        : Math.round(n * 100 / prev) };
  });
  const hires = [...accepted.values()].flatMap((o) => {
    const c = cands.find((x) => x.id === o.candidateId);
    return c === undefined || o.answeredOn === null ? []
      : [{ candId: c.id, name: c.name, title: o.title,
        days: days(c.appliedIso, o.answeredOn) }];
  });
  const sources = [...new Set(cands.map((c) => c.source))].sort()
    .map((source) => {
      const mine = rows.filter((x) => x.c.source === source);
      return { source, candidates: mine.length,
        interviewed: mine.filter((x) => idx(x.r) >= 2).length,
        offers: mine.filter((x) => idx(x.r) >= 3).length,
        hired: mine.filter((x) => idx(x.r) >= 4).length };
    });
  const made = offers.filter((o) => o.state === "sent" ||
    o.state === "accepted" || o.state === "declined");
  const em = d.recruiting.emiratisation();
  const targetBps = settingOf(d, s, "emiratisationTargetBps");
  const targetCount = Math.ceil(targetBps * em.headcount / 10000);
  const open = cands.filter((c) => !isClosed(c));
  const stageAges = d.recruiting.stageRules.filter((r) =>
    r.stage !== "hired").map((r) => {
    const here = open.filter((c) => c.stageNow === r.stage);
    const ages = here.map((c) => days(c.sinceIso, d.hiring.asOf));
    return { stage: r.stage, label: r.label, n: here.length,
      avgDays: ages.length === 0 ? null
        : Math.round(ages.reduce((n, x) => n + x, 0) / ages.length),
      overTarget: ages.filter((a) => a > r.days).length };
  });
  return { candidates: cands.length, open: open.length, hires,
    avgDays: hires.length === 0 ? null : Math.round(hires.reduce((n, h) =>
      n + h.days, 0) / hires.length), funnel, sources,
  offers: { made: made.length, accepted: made.filter((o) =>
    o.state === "accepted").length, declined: made.filter((o) =>
    o.state === "declined").length, waiting: offers.filter((o) =>
    o.state === "signing" || o.state === "ready").length,
  rate: made.filter((o) => o.state !== "sent").length === 0 ? null
    : Math.round(made.filter((o) => o.state === "accepted").length * 100 /
      made.filter((o) => o.state !== "sent").length) },
  emiratisation: { headcount: em.headcount, uae: em.uaeNationals,
    shareBps: Math.round(em.uaeNationals * 10000 / em.headcount),
    targetBps, targetCount, short: Math.max(0, targetCount -
      em.uaeNationals), pipeline: open.filter((c) => c.uaeNational)
      .length, accepted: [...accepted.keys()].filter((id) =>
      cands.find((c) => c.id === id)?.uaeNational === true).length,
    asOf: em.asOf }, stageAges };
}

export const percent = (bps: number): string =>
  `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
